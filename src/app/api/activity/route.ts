import { NextResponse } from "next/server";
import { serviceClient } from "@/lib/admin-api";

/**
 * POST /api/activity — privacy-safe app-open ping (2026-12-27).
 * The app sends coarse device facts; the server adds coarse
 * IP-derived city/region/country from edge headers. No IP address
 * or precise location is stored. One summary row per user in
 * user_activity (service-role only). Auth: the caller's own
 * Supabase Bearer token; a user can only ever ping for themselves.
 */

function clean(value: unknown, max = 80): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().slice(0, max);
  return v ? v : null;
}

export async function POST(req: Request) {
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ ok: false }, { status: 503 });
  const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!tok) return NextResponse.json({ ok: false }, { status: 401 });
  const { data: userData } = await admin.auth.getUser(tok);
  const uid = userData?.user?.id;
  if (!uid) return NextResponse.json({ ok: false }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    body = {};
  }

  const now = new Date().toISOString();
  const fields = {
    platform: clean(body.platform, 24),
    device_model: clean(body.deviceModel),
    os_name: clean(body.osName, 40),
    os_version: clean(body.osVersion, 40),
    app_version: clean(body.appVersion, 40),
    language: clean(body.language, 24),
    timezone: clean(body.timezone, 64),
    // Coarse edge geo only (Cloudflare / Vercel headers).
    country: clean(req.headers.get("cf-ipcountry") ?? req.headers.get("x-vercel-ip-country"), 8),
    region: clean(req.headers.get("x-vercel-ip-country-region"), 80),
    city: clean(
      (() => {
        const c = req.headers.get("x-vercel-ip-city");
        try { return c ? decodeURIComponent(c) : null; } catch { return c; }
      })(),
      80
    ),
    last_seen_at: now,
    updated_at: now,
  };

  const { data: existing } = await admin
    .from("user_activity")
    .select("app_opens, first_seen_at")
    .eq("user_id", uid)
    .maybeSingle();

  const { error } = await admin.from("user_activity").upsert(
    {
      user_id: uid,
      app_opens: (existing?.app_opens ?? 0) + 1,
      first_seen_at: existing?.first_seen_at ?? now,
      ...fields,
    },
    { onConflict: "user_id" }
  );
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true });
}
