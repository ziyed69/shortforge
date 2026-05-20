import { Suspense } from "react";
import { SuccessClient } from "./SuccessClient";

export default function SuccessPage() {
  return (
    <Suspense fallback={<main style={{ padding: "4rem", textAlign: "center" }}>Chargement…</main>}>
      <SuccessClient />
    </Suspense>
  );
}
