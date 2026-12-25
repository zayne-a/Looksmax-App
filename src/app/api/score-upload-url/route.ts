// Signed R2 upload URLs for scan photos (2026-12-25).
// Phone PUTs front/side direct to the private bucket, then calls
// /api/score-ai with frontKey/sideKey + scanRequestId. Server
// fetches, scores, deletes. When R2 env is absent this answers
// 503 r2_unavailable and the phone keeps the base64 path.
import { NextRequest, NextResponse } from "next/server";
import { r2ScanUploadUrls } from "../../../lib/cloudflare-edge";
import { sanitiseScanRequestId } from "../../../lib/score-reliability";
import { userIdForBearer } from "../../../lib/supabase-auth";

export async function POST(req: NextRequest) {
  const header = req.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return NextResponse.json({ ok: false, code: "auth_missing" }, { status: 401 });
  }
  const identity = await userIdForBearer(token);
  if (!identity.ok) {
    return NextResponse.json(
      { ok: false, code: identity.code },
      { status: identity.code === "auth_unavailable" ? 503 : 401 }
    );
  }
  let body: unknown;
  try { body = await req.json(); } catch {
    return NextResponse.json({ ok: false, code: "bad_request", detail: "body is not JSON" }, { status: 400 });
  }
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const scanRequestId =
    sanitiseScanRequestId(b.scanRequestId) ??
    sanitiseScanRequestId(b.scan_request_id) ??
    sanitiseScanRequestId(req.headers.get("x-scan-request-id"));
  if (!scanRequestId) {
    return NextResponse.json(
      { ok: false, code: "bad_request", detail: "scanRequestId required" },
      { status: 400 }
    );
  }
  const urls = r2ScanUploadUrls(identity.userId, scanRequestId);
  if (!urls) {
    return NextResponse.json(
      { ok: false, code: "r2_unavailable", detail: "R2 scan upload not configured", scanRequestId },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  return NextResponse.json(
    { ok: true, scanRequestId, transport: "r2", ...urls },
    { headers: { "Cache-Control": "no-store" } }
  );
}
