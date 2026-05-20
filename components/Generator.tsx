"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ViralPack } from "@/lib/types";
import type { QuotaSnapshot } from "@/lib/limits";
import { SubscribeButton } from "@/components/SubscribeButton";

function copy(text: string) {
  navigator.clipboard.writeText(text);
}

type Restrictions = { watermark?: boolean };

export function Generator() {
  const [idea, setIdea] = useState("");
  const [duration, setDuration] = useState("30");
  const [tone, setTone] = useState("viral");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pack, setPack] = useState<ViralPack | null>(null);
  const [mode, setMode] = useState<string>("");
  const [quota, setQuota] = useState<QuotaSnapshot | null>(null);
  const [restrictions, setRestrictions] = useState<Restrictions | null>(null);

  useEffect(() => {
    fetch("/api/quota")
      .then((r) => r.json())
      .then(setQuota)
      .catch(() => {});
  }, []);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea, duration: Number(duration), tone }),
      });
      const data = await res.json();
      if (data.quota) setQuota(data.quota);
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      setPack(data.pack);
      setMode(data.mode);
      setRestrictions(data.restrictions ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setLoading(false);
    }
  }

  const fullExport = pack
    ? `HOOKS:\n${pack.hooks.join("\n")}\n\nSCRIPT:\n${pack.script}\n\nHASHTAGS:\n${pack.hashtags.join(" ")}\n\nCAPTIONS:\n${pack.captions.join("\n")}`
    : "";

  const locked = quota && !quota.canGenerate && !quota.previewMode;

  return (
    <div className="generator-box">
      {quota && (
        <div className="quota-bar">
          <p>{quota.headline}</p>
          {quota.tier === "creator" && !quota.previewMode && (
            <p className="quota-sub">
              {quota.creatorMonthlyCap - quota.creatorUsedThisMonth} / {quota.creatorMonthlyCap} crédits ce mois-ci
            </p>
          )}
        </div>
      )}

      {locked && quota && (
        <div className="upsell-card card">
          {quota.needsTrialPayment ? (
            <>
              <h3>Essai — 3 €</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.95rem", margin: "0.5rem 0 1rem" }}>
                Une génération complète pour valider ShortForge sur ton idée.
              </p>
              <SubscribeButton plan="trial" label="Commencer — 3 €" />
            </>
          ) : (
            <>
              <h3>Passe Creator</h3>
              <p style={{ color: "var(--muted)", fontSize: "0.95rem", margin: "0.5rem 0 1rem" }}>
                200 crédits par mois pour publier régulièrement.
              </p>
              <SubscribeButton plan="creator" label="Creator — 19 €/mois" />
            </>
          )}
          <p style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "0.75rem" }}>
            <Link href="/#pricing">Voir les tarifs</Link>
          </p>
        </div>
      )}

      <div className="card">
        <textarea
          className="idea-input"
          placeholder="Ex : 3 habitudes qui sabotent ta concentration (faceless business)"
          value={idea}
          onChange={(e) => setIdea(e.target.value)}
          disabled={locked === true}
        />
        <div className="row">
          <div className="field">
            <label>Durée</label>
            <select value={duration} onChange={(e) => setDuration(e.target.value)} disabled={locked === true}>
              <option value="15">15 sec</option>
              <option value="30">30 sec</option>
              <option value="60">60 sec</option>
            </select>
          </div>
          <div className="field">
            <label>Ton</label>
            <select value={tone} onChange={(e) => setTone(e.target.value)} disabled={locked === true}>
              <option value="viral">Viral / choc</option>
              <option value="story">Storytelling</option>
              <option value="edu">Éducatif rapide</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={loading || idea.length < 5 || locked === true}
          onClick={generate}
        >
          {loading ? "Forge en cours… ~15 sec" : "Forger mon pack viral"}
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}

      {pack && (
        <div className="results">
          {restrictions?.watermark && (
            <div className="demo-banner">
              <strong>Essai</strong> — filigrane léger. <Link href="/#pricing">Creator</Link> pour export sans filigrane.
            </div>
          )}

          <div className="card">
            <p style={{ textAlign: "center", color: "var(--muted)", fontSize: "0.85rem" }}>
              Score viralité · {mode === "mistral" ? "Mistral" : mode === "openai" ? "OpenAI" : "fallback"}
            </p>
            <div className="score-ring">{pack.viralityScore}/100</div>
          </div>

          <div className="result-grid">
            <div className="card result-card">
              <h3>Hooks viraux</h3>
              {pack.hooks.map((h, i) => (
                <div key={i} className="hook-item" onClick={() => copy(h)} title="Cliquer pour copier">
                  {h}
                </div>
              ))}
            </div>

            <div className="card result-card">
              <h3>Script voix off</h3>
              {restrictions?.watermark && (
                <p className="watermark-strip">SHORTFORGE · essai — Creator pour export sans filigrane</p>
              )}
              <div className="script-block">{pack.script}</div>
              <button type="button" className="copy-btn" onClick={() => copy(pack.script)}>
                Copier le script
              </button>
            </div>

            <div className="card result-card">
              <h3>Sous-titres (lignes)</h3>
              {pack.captions.map((c, i) => (
                <p key={i} style={{ marginBottom: "0.35rem", color: "#d4d4d8" }}>
                  {c}
                </p>
              ))}
            </div>

            <div className="card result-card">
              <h3>Hashtags</h3>
              <div>
                {pack.hashtags.map((t) => (
                  <span key={t} className="tag">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="card result-card">
              <h3>Plan de coupe (secondes)</h3>
              {pack.structure.map((s, i) => (
                <p key={i} style={{ marginBottom: "0.5rem", fontSize: "0.9rem", color: "var(--muted)" }}>
                  <strong style={{ color: "var(--accent2)" }}>{s.second}</strong> — {s.visual} — « {s.text} »
                </p>
              ))}
            </div>

            <div className="card result-card">
              <h3>Conseils montage</h3>
              <ul style={{ paddingLeft: "1.2rem", color: "var(--muted)" }}>
                {pack.tips.map((t) => (
                  <li key={t} style={{ marginBottom: "0.35rem" }}>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost"
            style={{ width: "100%", marginTop: "1rem" }}
            onClick={() => copy(fullExport)}
          >
            Copier tout le pack
          </button>

          {quota?.tier === "trial" && (
            <div className="v2-banner" style={{ marginTop: "1rem" }}>
              Tu scales ? <SubscribeButton plan="creator" label="Passer Creator — 19 €/mois" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
