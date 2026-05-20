import { NextRequest, NextResponse } from "next/server";
import { readUsage, activateCreatorSubscription, activatePaidTrial, attach } from "@/lib/limits";
import { getStripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId) {
      return NextResponse.json({ error: "session_id manquant" }, { status: 400 });
    }
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid" && session.status !== "complete") {
      return NextResponse.json({ error: "Paiement non confirmé" }, { status: 402 });
    }

    let u = readUsage(req);
    let kind: "trial" | "creator" = "creator";

    if (session.mode === "payment") {
      kind = "trial";
      u = activatePaidTrial(u);
    } else if (session.mode === "subscription") {
      kind = "creator";
      u = activateCreatorSubscription(u);
    } else {
      return NextResponse.json({ error: "Type de session inconnu" }, { status: 400 });
    }

    const res = NextResponse.json({ ok: true, kind });
    attach(res, u);
    return res;
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur" },
      { status: 500 }
    );
  }
}
