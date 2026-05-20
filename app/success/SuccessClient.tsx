"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { SubscribeButton } from "@/components/SubscribeButton";

export function SuccessClient() {
  const params = useSearchParams();
  const [status, setStatus] = useState<"loading" | "ok" | "err">("loading");
  const [kind, setKind] = useState<"trial" | "creator" | null>(null);

  useEffect(() => {
    const id = params.get("session_id");
    const hint = params.get("kind");
    if (!id) {
      setStatus("ok");
      setKind(hint === "trial" || hint === "starter" ? "trial" : hint === "creator" ? "creator" : null);
      return;
    }
    fetch("/api/premium/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) {
          setStatus("err");
          return;
        }
        setKind(data.kind === "trial" ? "trial" : "creator");
        setStatus("ok");
      })
      .catch(() => setStatus("err"));
  }, [params]);

  const title =
    kind === "trial" ? "Essai 3 € activé" : kind === "creator" ? "Creator activé" : "Paiement reçu";

  const subtitle =
    status === "loading"
      ? "Activation en cours…"
      : status === "err"
        ? "Impossible de confirmer le paiement. Rafraîchis la page."
        : kind === "trial"
          ? "1 génération débloquée. Forge ton pack, puis passe Creator si tu scales."
          : kind === "creator"
            ? "200 crédits / mois. Studio complet — à toi de poster."
            : "Retourne au studio.";

  return (
    <>
      <Header />
      <main className="container" style={{ padding: "4rem 0", textAlign: "center" }}>
        <h1>{title}</h1>
        <p style={{ color: "var(--muted)", margin: "1rem auto 2rem", maxWidth: 480 }}>{subtitle}</p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/create" className="btn btn-primary">
            Forger un pack
          </Link>
          {kind === "trial" && <SubscribeButton plan="creator" label="Passer Creator" />}
        </div>
      </main>
    </>
  );
}
