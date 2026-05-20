"use client";

import { useState } from "react";

type Plan = "trial" | "creator";

export function SubscribeButton({
  plan = "creator",
  label,
}: {
  plan?: Plan;
  label?: string;
}) {
  const [loading, setLoading] = useState(false);

  const defaultLabel = plan === "trial" ? "Essai 3 € — 1 génération" : "Creator — 19 €/mois";

  async function go() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      if (data.url) window.location.href = data.url;
    } finally {
      setLoading(false);
    }
  }

  return (
    <button type="button" className="btn btn-primary" onClick={go} disabled={loading}>
      {loading ? "…" : label ?? defaultLabel}
    </button>
  );
}
