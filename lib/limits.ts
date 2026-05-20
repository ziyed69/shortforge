import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { AccessTier } from "./types";

/** v3 — pas de gratuit : Trial 3€ = 1 génération (1×) puis Creator abo. */
export type Usage = {
  v: 3;
  month: string;
  lastMs: number;
  trialPurchased: boolean;
  trialUntil: string | null;
  trialCredits: number;
  creatorMonthlyUsed: number;
  premium: boolean;
  premiumUntil: string | null;
};

export type QuotaSnapshot = {
  tier: AccessTier | "locked";
  headline: string;
  trialCreditsLeft: number;
  trialEndsAt: string | null;
  trialPurchased: boolean;
  creatorUsedThisMonth: number;
  creatorMonthlyCap: number;
  canGenerate: boolean;
  needsTrialPayment: boolean;
  needsSubscription: boolean;
  previewMode: boolean;
};

/** Accès ouvert pour prévisualiser le produit (dev par défaut, ou SHORTFORGE_PREVIEW=1). */
export function isPreviewMode(): boolean {
  const v = process.env.SHORTFORGE_PREVIEW?.trim().toLowerCase();
  if (v === "1" || v === "true") return true;
  if (v === "0" || v === "false") return false;
  return process.env.NODE_ENV !== "production";
}

const COOKIE = "sf_usage";

/** Essai payant 3 € : exactement 1 génération (fenêtre 7 j pour l'utiliser). */
export const TRIAL_DAYS = 7;
export const TRIAL_CREDITS = 1;
export const CREATOR_MONTHLY_CAP = 200;

function secret(): string {
  const s = process.env.QUOTA_SECRET?.trim();
  if (!s || s.length < 16) throw new Error("QUOTA_SECRET manquant sur Vercel.");
  return s;
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function sign(payload: string) {
  const sig = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verify(raw: string): string | null {
  const i = raw.lastIndexOf(".");
  if (i < 0) return null;
  const payload = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const exp = crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(exp);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return payload;
}

export function freshUsage(): Usage {
  return {
    v: 3,
    month: currentMonth(),
    lastMs: 0,
    trialPurchased: false,
    trialUntil: null,
    trialCredits: 0,
    creatorMonthlyUsed: 0,
    premium: false,
    premiumUntil: null,
  };
}

function isPremium(u: Usage) {
  return u.premium && u.premiumUntil && new Date(u.premiumUntil) > new Date();
}

function isTrialActive(u: Usage) {
  if (!u.trialPurchased || !u.trialUntil) return false;
  if (new Date(u.trialUntil) <= new Date()) return false;
  if (u.trialCredits <= 0) return false;
  return true;
}

export function canPurchaseTrial(u: Usage) {
  return !u.trialPurchased;
}

type LegacyV2 = {
  v?: number;
  freeUsed?: number;
  starterCredits?: number;
  trialPurchased?: boolean;
  trialUntil?: string | null;
  trialCredits?: number;
  premium?: boolean;
  premiumUntil?: string | null;
  lastMs?: number;
  creatorMonthlyUsed?: number;
};

function migrateToV3(json: LegacyV2): Usage {
  if (json.v === 3) return normalizeMonth(json as Usage);

  const n = freshUsage();
  n.lastMs = typeof json.lastMs === "number" ? json.lastMs : 0;
  n.creatorMonthlyUsed = typeof json.creatorMonthlyUsed === "number" ? json.creatorMonthlyUsed : 0;

  if (json.premium && json.premiumUntil && new Date(json.premiumUntil) > new Date()) {
    n.premium = true;
    n.premiumUntil = json.premiumUntil;
  }

  if (json.trialPurchased && json.trialUntil) {
    n.trialPurchased = true;
    n.trialUntil = json.trialUntil;
    n.trialCredits = typeof json.trialCredits === "number" ? json.trialCredits : 0;
  } else if (typeof json.starterCredits === "number" && json.starterCredits > 0) {
    const until = new Date();
    until.setDate(until.getDate() + TRIAL_DAYS);
    n.trialPurchased = true;
    n.trialUntil = until.toISOString();
    n.trialCredits = Math.min(TRIAL_CREDITS, json.starterCredits);
  }

  return normalizeMonth(n);
}

function normalizeMonth(u: Usage): Usage {
  const m = currentMonth();
  if (u.month !== m) {
    return { ...u, month: m, creatorMonthlyUsed: 0 };
  }
  return u;
}

export function readUsage(req: NextRequest): Usage {
  const raw = req.cookies.get(COOKIE)?.value;
  if (!raw) return freshUsage();
  const p = verify(raw);
  if (!p) return freshUsage();
  try {
    const json = JSON.parse(Buffer.from(p, "base64url").toString()) as LegacyV2;
    return migrateToV3(json);
  } catch {
    return freshUsage();
  }
}

function write(res: NextResponse, u: Usage) {
  const payload = Buffer.from(JSON.stringify(u)).toString("base64url");
  res.cookies.set(COOKIE, sign(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 120,
  });
}

export function nextAccessTier(u: Usage): AccessTier | null {
  if (isPreviewMode()) return "creator";
  const up = normalizeMonth(u);
  if (isPremium(up)) {
    if (up.creatorMonthlyUsed >= CREATOR_MONTHLY_CAP) return null;
    return "creator";
  }
  if (isTrialActive(up)) return "trial";
  return null;
}

export function snapshot(u: Usage): QuotaSnapshot {
  const up = normalizeMonth(u);
  const preview = isPreviewMode();

  if (preview) {
    return {
      tier: "creator",
      headline: "Mode preview — studio ouvert pour test",
      trialCreditsLeft: up.trialCredits,
      trialEndsAt: up.trialUntil,
      trialPurchased: up.trialPurchased,
      creatorUsedThisMonth: up.creatorMonthlyUsed,
      creatorMonthlyCap: CREATOR_MONTHLY_CAP,
      canGenerate: true,
      needsTrialPayment: false,
      needsSubscription: false,
      previewMode: true,
    };
  }

  const premium = isPremium(up);
  const trialActive = isTrialActive(up);
  const tier: QuotaSnapshot["tier"] = premium ? "creator" : trialActive ? "trial" : "locked";
  const canGenerate = nextAccessTier(up) !== null;
  const needsTrialPayment = !up.trialPurchased && !premium;
  const needsSubscription = up.trialPurchased && !premium && !trialActive;

  let headline = "";
  if (premium) {
    headline = `Creator — ${CREATOR_MONTHLY_CAP - up.creatorMonthlyUsed} crédits restants ce mois-ci`;
  } else if (trialActive) {
    const daysLeft = Math.max(
      0,
      Math.ceil((new Date(up.trialUntil!).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    );
    headline =
      up.trialCredits > 0
        ? `Essai 3 € — 1 génération restante (${daysLeft} jour${daysLeft > 1 ? "s" : ""} pour l'utiliser)`
        : `Essai 3 € — génération utilisée`;
  } else if (needsTrialPayment) {
    headline = "Débloque l'essai à 3 € pour forger ton premier pack";
  } else if (needsSubscription) {
    headline = "Essai terminé — passe Creator (19 €/mois) pour continuer";
  } else {
    headline = "Accès verrouillé";
  }

  return {
    tier,
    headline,
    trialCreditsLeft: up.trialCredits,
    trialEndsAt: up.trialUntil,
    trialPurchased: up.trialPurchased,
    creatorUsedThisMonth: up.creatorMonthlyUsed,
    creatorMonthlyCap: CREATOR_MONTHLY_CAP,
    canGenerate,
    needsTrialPayment,
    needsSubscription,
    previewMode: false,
  };
}

export function consume(req: NextRequest): { ok: true; usage: Usage; tier: AccessTier } | { ok: false; usage: Usage; error: string } {
  let u = readUsage(req);
  u = normalizeMonth(u);
  const now = Date.now();

  if (now - u.lastMs < 3000) {
    return { ok: false, usage: u, error: "Attends 3 secondes entre chaque génération." };
  }

  if (isPreviewMode()) {
    u.lastMs = now;
    return { ok: true, usage: u, tier: "creator" };
  }

  const tier = nextAccessTier(u);
  if (!tier) {
    if (isPremium(u) && u.creatorMonthlyUsed >= CREATOR_MONTHLY_CAP) {
      return {
        ok: false,
        usage: u,
        error: `Quota mensuel atteint (${CREATOR_MONTHLY_CAP} crédits). Réessaie le mois prochain.`,
      };
    }
    if (!u.trialPurchased) {
      return {
        ok: false,
        usage: u,
        error: "Débloque l'essai à 3 € pour ta première génération.",
      };
    }
    return {
      ok: false,
      usage: u,
      error: "Ton essai est terminé. Passe Creator (19 €/mois) pour continuer à forger des packs.",
    };
  }

  if (tier === "creator") {
    u.creatorMonthlyUsed += 1;
  } else {
    u.trialCredits -= 1;
  }
  u.lastMs = now;
  return { ok: true, usage: u, tier };
}

export function jsonOk(data: object, u: Usage, status = 200) {
  const res = NextResponse.json({ ...data, quota: snapshot(u) }, { status });
  write(res, u);
  return res;
}

export function jsonErr(error: string, u: Usage, status: number) {
  const res = NextResponse.json({ error, quota: snapshot(u) }, { status });
  write(res, u);
  return res;
}

/** Active l'essai payant 3 € — une seule fois par appareil (cookie). */
export function activatePaidTrial(u: Usage): Usage {
  if (u.trialPurchased) return u;
  const until = new Date();
  until.setDate(until.getDate() + TRIAL_DAYS);
  u.trialPurchased = true;
  u.trialUntil = until.toISOString();
  u.trialCredits = TRIAL_CREDITS;
  return u;
}

export function activateCreatorSubscription(u: Usage): Usage {
  const until = new Date();
  until.setDate(until.getDate() + 31);
  u.premium = true;
  u.premiumUntil = until.toISOString();
  return u;
}

export function attach(res: NextResponse, u: Usage) {
  write(res, u);
}
