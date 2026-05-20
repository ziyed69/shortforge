import { NextRequest, NextResponse } from "next/server";
import { readUsage, snapshot, attach } from "@/lib/limits";

export async function GET(req: NextRequest) {
  const u = readUsage(req);
  const res = NextResponse.json(snapshot(u));
  attach(res, u);
  return res;
}
