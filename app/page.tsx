import Link from "next/link";
import { Header } from "@/components/Header";
import { SubscribeButton } from "@/components/SubscribeButton";

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <section className="hero container">
          <p className="badge">TikTok & Shorts · faceless</p>
          <h1>
            Des shorts qui
            <br />
            arrêtent le scroll.
          </h1>
          <p>
            Colle ton idée. Reçois hooks, script voix off, plan de coupe, sous-titres et hashtags — prêt à tourner en quelques minutes.
          </p>
          <div className="hero-cta">
            <Link href="/create" className="btn btn-primary">
              Ouvrir le studio
            </Link>
            <Link href="#pricing" className="btn btn-ghost">
              Voir les tarifs
            </Link>
          </div>
        </section>

        <section className="container section-tight">
          <h2 className="section-title">Ton pack viral, en un clic</h2>
          <div className="pricing">
            {[
              ["🎣", "Hooks stop-scroll", "3 angles pour capter avant la 2e seconde"],
              ["📝", "Script voix off", "Timing, pauses et CTA intégrés"],
              ["💬", "Sous-titres", "Lignes prêtes pour CapCut ou Premiere"],
              ["#️⃣", "Hashtags FYP", "Mix niche + découverte"],
              ["🎬", "Plan de coupe", "Quoi montrer, seconde par seconde"],
              ["📈", "Score viralité", "Estimation rétention + rythme"],
            ].map(([icon, title, desc]) => (
              <div key={title} className="card">
                <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>{icon}</div>
                <h3>{title}</h3>
                <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginTop: "0.35rem" }}>{desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className="container section-wide">
          <h2 className="section-title">Tarifs</h2>
          <p className="section-lead">
            Commence petit. Scale quand tu publies tous les jours.
          </p>
          <div className="pricing pricing-two">
            <div className="card">
              <p className="plan-label">Découverte</p>
              <h3>Essai</h3>
              <p className="price">3 €</p>
              <p className="plan-note">paiement unique</p>
              <ul className="plan-list">
                <li>1 génération complète</li>
                <li>Hooks + script + plan + hashtags</li>
                <li>Idéal pour valider la qualité</li>
              </ul>
              <div className="plan-btn">
                <SubscribeButton plan="trial" label="Commencer — 3 €" />
              </div>
            </div>

            <div className="card featured">
              <p className="plan-label">Recommandé</p>
              <h3>Creator</h3>
              <p className="price">19 €</p>
              <p className="plan-note">/ mois · 200 crédits</p>
              <ul className="plan-list">
                <li>Packs illimités dans la limite des crédits</li>
                <li>Export sans filigrane</li>
                <li>Score viralité + conseils montage</li>
              </ul>
              <div className="plan-btn">
                <SubscribeButton plan="creator" label="Creator — 19 €/mois" />
              </div>
            </div>
          </div>
        </section>

        <section className="container section-wide" style={{ paddingBottom: "4rem", textAlign: "center" }}>
          <Link href="/create" className="btn btn-primary">
            Créer mon premier short
          </Link>
        </section>
      </main>
    </>
  );
}
