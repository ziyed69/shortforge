import { Header } from "@/components/Header";
import { Generator } from "@/components/Generator";

export default function CreatePage() {
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "2rem 0 4rem" }}>
        <h1 style={{ textAlign: "center", marginBottom: "0.5rem" }}>Studio</h1>
        <p style={{ textAlign: "center", color: "var(--muted)", marginBottom: "2rem", maxWidth: 480, marginInline: "auto" }}>
          Une idée → hooks, script, plan de coupe et hashtags.
        </p>
        <Generator />
      </main>
    </>
  );
}
