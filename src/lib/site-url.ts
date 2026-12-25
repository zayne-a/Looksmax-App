/**
 * Single source for the public site origin. Launch domain decision
 * (2026-12-25): mewmax.xyz is live (Hostinger registrar, Cloudflare
 * DNS, Vercel origin). NEXT_PUBLIC_SITE_URL overrides for a future
 * domain switch; default is the launch domain so canonical, sitemap,
 * robots and JSON-LD are correct without env access.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://mewmax.xyz"
).replace(/\/$/, "");
export const SITE_HOST = new URL(SITE_URL).hostname;
export const LEGACY_SITE_HOST = "looksmax-app-ten.vercel.app";
