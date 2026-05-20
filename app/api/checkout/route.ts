import { NextRequest, NextResponse } from "next/server";
import { readUsage, canPurchaseTrial } from "@/lib/limits";
import { getStripe } from "@/lib/stripe";

type Plan = "trial" | "creator";

function resolvePlan(raw: unknown): Plan {
  if (raw === "trial" || raw === "starter") return "trial";
  return "creator";
}

export async function POST(req: NextRequest) {
  try {
    let plan: Plan = "creator";
    try {
      const body = await req.json();
      plan = resolvePlan(body?.plan);
    } catch {
      /* body vide = creator */
    }

    const trialId =
      process.env.STRIPE_PRICE_TRIAL?.trim() || process.env.STRIPE_PRICE_STARTER?.trim();
    const creatorId =
      process.env.STRIPE_PRICE_CREATOR?.trim() || process.env.STRIPE_PRICE_ID?.trim();

    if (plan === "trial" && !trialId) {
      return NextResponse.json(
        { error: "STRIPE_PRICE_TRIAL (ou STRIPE_PRICE_STARTER) non configuré." },
        { status: 500 }
      );
    }
    if (plan === "creator" && !creatorId) {
      return NextResponse.json(
        { error: "STRIPE_PRICE_CREATOR (ou STRIPE_PRICE_ID) non configuré." },
        { status: 500 }
      );
    }

    if (plan === "trial") {
      const u = readUsage(req);
      if (!canPurchaseTrial(u)) {
        return NextResponse.json(
          {
            error:
              "Tu as déjà utilisé l'essai à 3 € sur cet appareil. Passe Creator (19 €/mois) pour continuer.",
          },
          { status: 403 }
        );
      }
    }

    const origin = req.headers.get("origin") ?? req.nextUrl.origin;

    if (plan === "trial") {
      const session = await getStripe().checkout.sessions.create({
        mode: "payment",
        line_items: [{ price: trialId!, quantity: 1 }],
        success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}&kind=trial`,
        cancel_url: `${origin}/#pricing`,
        metadata: { shortforge_plan: "trial" },
      });
      if (!session.url) {
        return NextResponse.json({ error: "Session Stripe invalide." }, { status: 500 });
      }
      return NextResponse.json({ url: session.url });
    }

    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: creatorId!, quantity: 1 }],
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}&kind=creator`,
      cancel_url: `${origin}/#pricing`,
      metadata: { shortforge_plan: "creator" },
    });
    if (!session.url) {
      return NextResponse.json({ error: "Session Stripe invalide." }, { status: 500 });
    }
    return NextResponse.json({ url: session.url });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur" },
      { status: 500 }
    );
  }
}
