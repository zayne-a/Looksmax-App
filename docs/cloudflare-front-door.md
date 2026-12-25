# Cloudflare in front of Vercel (future, needs custom domain)

Do not activate until Zayne owns a domain and Cloudflare credentials exist.
Current `looksmax-app-ten.vercel.app` cannot be proxied by Cloudflare.

## Shape
Cloudflare DNS proxy (orange cloud) -> Vercel origin. Site stays on Vercel.
SSL/TLS Full (Strict). HTTP/3 and Brotli on. Smart Tiered Cache on.
Early Hints if plan allows. No Rocket Loader.

## Cache rules, in order
1. Bypass: `/admin*`, `/kv2*`, `/portal*`, `/api/*`, `/dashboard*`,
   `/coach*`, `/plan*`, `/scan*`, `/quiz*`, `/paywall*`, auth routes,
   any request with session cookie, any non-GET.
2. Bypass RSC navigation requests (`_rsc` query) until cache-key
   separation from HTML is proven. Cloudflare does not reliably vary
   on Next RSC headers by default; serving HTML for an RSC request
   would break client navigation.
3. Eligible: `/_next/static/*` edge TTL 1 year, respect origin.
4. Eligible: `/images/*`, `/icon.svg` long TTL.
5. Eligible: public HTML (`/`, `/learn*`, `/guides*`, `/vault*`,
   `/calculators*`, `/how-the-scan-works`, legal) edge TTL short
   (300s) with stale-while-revalidate from origin, purge on deploy.

## Benefit and limit
Helps first load and repeat asset/HTML delivery from a nearer edge,
especially India mobile. Does not fix hydration, prefetch design,
fade-in delay, or RSC navigation-stage fetches. Those are code fixes,
shipped separately. Vercel already edge-caches baked pages, so gain
is incremental, not transformational. Double CDN adds stale risk:
purge Cloudflare on every deploy or keep HTML TTL short.
