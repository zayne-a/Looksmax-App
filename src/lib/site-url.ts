/**
 * Single source for the public site origin. Launch domain decision
 * (2026-12-25): mewmax.xyz at launch, change later if needed.
 * Switch = set NEXT_PUBLIC_SITE_URL=https://mewmax.xyz in Vercel,
 * add domain + redirects, redeploy. Canonical stays on the current
 * vercel.app origin until that switch is ordered.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://looksmax-app-ten.vercel.app"
).replace(/\/$/, "");
export const SITE_HOST = new URL(SITE_URL).hostname;
