// Fast public health: no auth, no DB, booleans only, no secrets.
// Readiness flags tell the phone/ops which lanes are configured
// (R2, paid key) without probing anything slow.
import { connection, NextResponse } from "next/server";
import { buildHealthPayload } from "../../../lib/cloudflare-edge";

export async function GET() {
  await connection(); // per-request under Cache Components
  return NextResponse.json(buildHealthPayload(), {
    headers: { "Cache-Control": "no-store" },
  });
}
