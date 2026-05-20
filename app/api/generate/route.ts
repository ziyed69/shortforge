import { NextRequest, NextResponse } from "next/server";
import { consume, jsonOk, jsonErr, readUsage } from "@/lib/limits";
import { buildViralPack } from "@/lib/viral-pack";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { idea, duration = 30, tone = "viral" } = await req.json();

    if (!idea?.trim() || idea.length < 5) {
      const u = readUsage(req);
      return jsonErr("Décris ton idée en au moins 5 caractères.", u, 400);
    }

    const gate = consume(req);
    if (!gate.ok) return jsonErr(gate.error, gate.usage, 429);

    const { pack, mode } = await buildViralPack(idea.trim(), Number(duration) || 30, tone, gate.tier);

    const restrictions =
      gate.tier === "trial"
        ? { watermark: true as const }
        : { watermark: false as const };

    return jsonOk({ pack, mode, restrictions }, gate.usage);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur" },
      { status: 500 }
    );
  }
}
