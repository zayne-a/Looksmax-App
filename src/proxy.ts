import { NextResponse, type NextRequest } from "next/server";
import { adminHostEnforced, kv2Allowed } from "@/lib/admin-host";

/**
 * /kv2 host gate (2026-12-25): admin login only on ad.<domain>.
 * Main public host gets a plain 404 once enforcement is on
 * (ADMIN_HOSTS configured). Until the subdomain exists, transition
 * state keeps owner access and marks the response header so the
 * state is visible, never silent. /admin and admin APIs keep their
 * existing is_admin authorization untouched.
 */
export function proxy(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!kv2Allowed(host)) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "x-robots-tag": "noindex, nofollow" },
    });
  }
  const res = NextResponse.next();
  res.headers.set(
    "x-admin-host-mode",
    adminHostEnforced() ? "enforced" : "transition"
  );
  return res;
}

export const config = {
  matcher: ["/kv2", "/kv2/:path*"],
};
