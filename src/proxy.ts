import { NextResponse, type NextRequest } from "next/server";
import { adminHostEnforced, isAdminHost, kv2Allowed, normaliseHost } from "@/lib/admin-host";
import { LEGACY_SITE_HOST, SITE_URL } from "@/lib/site-url";

/**
 * Domain launch gate (2026-12-25):
 * - /kv2 only on ad.mewmax.xyz; main host gets plain 404.
 * - Legacy looksmax-app-ten.vercel.app page requests 308 to
 *   mewmax.xyz. API and asset paths are excluded by the matcher and
 *   the method check, so the phone app scan API base keeps working
 *   until it is moved by remote config.
 * /admin and admin APIs keep existing is_admin authorization.
 */
export function proxy(request: NextRequest) {
  const host = normaliseHost(
    request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  );
  const { pathname, search } = request.nextUrl;

  if (pathname === "/kv2" || pathname.startsWith("/kv2/")) {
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

  // Admin host stays on ad.*: never bounce to apex and never reveal
  // the admin door path. Zayne writes /kv2 manually, so root and
  // other non-admin paths return a neutral 404.
  if (
    isAdminHost(host) &&
    !pathname.startsWith("/admin") &&
    !pathname.startsWith("/reset-password")
  ) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "x-robots-tag": "noindex, nofollow" },
    });
  }

  if (
    host === LEGACY_SITE_HOST &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    return NextResponse.redirect(`${SITE_URL}${pathname}${search}`, 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|logo.svg|icon-maskable.svg|icon$|apple-icon$|opengraph-image$|twitter-image$).*)"],
};
