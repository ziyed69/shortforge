import type { ViralPack, AccessTier } from "./types";
import { generateText } from "./llm";

const SYSTEM = `Tu es un expert TikTok/Reels faceless (hooks viraux, rétention, CTR).
Réponds UNIQUEMENT en JSON valide, sans markdown autour:
{
  "hooks": ["hook1","hook2","hook3"],
  "script": "script voix off complet avec [PAUSE] pour respirations",
  "captions": ["ligne sous-titre 1", "ligne 2", ...],
  "hashtags": ["#tag1", "#tag2", ...],
  "structure": [{"second":"0-3s","visual":"zoom texte","text":"hook à l'écran"}, ...],
  "viralityScore": 75,
  "tips": ["conseil montage 1", "conseil 2"]
}
Règles: français, TikTok vertical 9:16, hook en 2 secondes, pattern interrupt, CTA fin.`;

export function localViralPack(idea: string, duration: number): ViralPack {
  const hook = `Tu ne savais pas ça sur ${idea}…`;
  return {
    hooks: [
      hook,
      `Stop scroll — ${idea} expliqué en ${duration}s`,
      `Personne ne te dit la vérité sur ${idea}`,
    ],
    script: `[0-2s] ${hook}\n[2-${duration}s] Voici le point #1…\n[fin] Commente si tu veux la partie 2.`,
    captions: [hook, "Point clé #1", "Sauvegarde pour plus tard"],
    hashtags: ["#fyp", "#pourtoi", "#faceless", `#${idea.replace(/\s+/g, "").slice(0, 20)}`],
    structure: [
      { second: "0-2s", visual: "Gros texte + zoom", text: hook },
      { second: "3-15s", visual: "B-roll stock / écran", text: "Explication rapide" },
      { second: "fin", visual: "CTA écran", text: "Suis pour la suite" },
    ],
    viralityScore: 68,
    tips: [
      "Ajoute des sous-titres mot par mot (CapCut)",
      "Son tendance TikTok en fond à -20dB",
      "Export 1080x1920 30fps",
    ],
  };
}

export async function buildViralPack(
  idea: string,
  duration: number,
  tone: string,
  _tier: AccessTier
): Promise<{ pack: ViralPack; mode: string }> {
  const local = localViralPack(idea, duration);

  const { text, mode } = await generateText(
    SYSTEM,
    `Idée: ${idea}\nDurée cible: ${duration} secondes\nTon: ${tone}\nNiche: faceless TikTok\nPack: complet créateur`,
    1400
  );

  if (!text || mode === "free") {
    return { pack: local, mode: "free" };
  }

  try {
    const json = extractJson(text);
    const pack = validatePack(json, local);
    return { pack, mode };
  } catch {
    return { pack: local, mode: "free" };
  }
}

function extractJson(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("no json");
  return JSON.parse(raw.slice(start, end + 1));
}

function validatePack(data: unknown, fallback: ViralPack): ViralPack {
  const d = data as Partial<ViralPack>;
  return {
    hooks: Array.isArray(d.hooks) && d.hooks.length >= 2 ? d.hooks.slice(0, 5) : fallback.hooks,
    script: typeof d.script === "string" && d.script.length > 20 ? d.script : fallback.script,
    captions: Array.isArray(d.captions) ? d.captions : fallback.captions,
    hashtags: Array.isArray(d.hashtags) ? d.hashtags : fallback.hashtags,
    structure: Array.isArray(d.structure) ? d.structure : fallback.structure,
    viralityScore:
      typeof d.viralityScore === "number"
        ? Math.min(99, Math.max(40, d.viralityScore))
        : fallback.viralityScore,
    tips: Array.isArray(d.tips) ? d.tips : fallback.tips,
  };
}
