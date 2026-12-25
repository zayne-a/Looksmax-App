// Signed R2 upload URL for one meal photo (2026-12-25).
// Phone PUTs the photo direct to the private bucket, then calls
// /api/meal-ai with mealKey (+ mealRequestId). Server fetches,
// analyses, and ALWAYS deletes the object. When R2 env is absent
// this answers 503 r2_unavailable and the phone keeps base64.
//
// Meal tracking is Pro: the premium/admin gate is enforced HERE
// server-side too, so a free account cannot fill the bucket with
// uploads it could never analyse. Same entitlement shape as
// /api/meal-ai (profiles.is_premium / is_admin via service role).
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { r2MealUploadUrl } from "../../../lib/cloudflare-edge";
import { sanitiseScanRequestId } from "../../../lib/score-reliability";

/** Hard byte cap /api/meal-ai enforces on the fetched object
 *  (same budget as the base64 path: 4,000,000 base64 chars). */
const MAX_MEAL_PHOTO_BYTES = 3_000_000;

function err(error: string, detail: string, status: number): NextResponse {
  return NextResponse.json(
    { ok: false, error, code: error, detail },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return err("meal_ai_not_configured", "Meal tracking is not configured yet.", 503);
  }
  const authHeader = req.headers.get("authorization") ?? "";
  const tok = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!tok) return err("unauthorized", "Sign in required.", 401);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  let userId: string | null = null;
  let isPremium = false;
  let isAdmin = false;
  try {
    const { data: userData } = await admin.auth.getUser(tok);
    userId = userData?.user?.id ?? null;
    if (userId) {
      const { data: profile } = await admin
        .from("profiles")
        .select("is_admin, is_premium")
        .eq("id", userId)
        .single();
      isAdmin = Boolean(profile?.is_admin);
      isPremium = Boolean(profile?.is_premium);
      if (!profile) userId = null;
    }
  } catch {
    userId = null;
  }
  if (!userId) return err("unauthorized", "Sign in required.", 401);
  if (!isPremium && !isAdmin) {
    return err("pro_only", "Meal tracking is part of MewMax Pro.", 403);
  }

  // Body is optional: a client-supplied mealRequestId ties the key
  // to its own request tracking; absent one, the server mints it.
  let body: Record<string, unknown> = {};
  try {
    const parsed = (await req.json()) as unknown;
    if (typeof parsed === "object" && parsed !== null) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    // Empty/non-JSON body is fine — id is generated below.
  }
  const mealRequestId =
    sanitiseScanRequestId(body.mealRequestId) ??
    sanitiseScanRequestId(body.meal_request_id) ??
    sanitiseScanRequestId(req.headers.get("x-meal-request-id")) ??
    randomUUID();

  const upload = r2MealUploadUrl(userId, mealRequestId);
  if (!upload) {
    return err(
      "r2_unavailable",
      "R2 meal upload not configured; use base64.",
      503
    );
  }
  return NextResponse.json(
    {
      ok: true,
      mealRequestId,
      transport: "r2",
      mealKey: upload.mealKey,
      mealPutUrl: upload.mealPutUrl,
      uploadUrl: upload.mealPutUrl,
      expiresSeconds: upload.expiresSeconds,
      maxBytes: MAX_MEAL_PHOTO_BYTES,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET(): Promise<NextResponse> {
  return err("method_not_allowed", "POST only.", 405);
}
