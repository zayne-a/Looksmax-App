/**
 * Host-based admin entry (Zayne, 2026-12-25): /kv2 lives only on
 * the admin subdomain, ad.<domain>. Main public host returns 404
 * once enforcement is on.
 *
 * Live since 2026-12-25: ad.mewmax.xyz resolves and serves /kv2,
 * so enforcement is ON by default. ADMIN_HOSTS overrides the list;
 * ADMIN_HOST_ENFORCEMENT=off is the emergency escape hatch only.
 * See docs/admin-domain.md.
 */
export function normaliseHost(host: string | null | undefined): string {
  return (host ?? "").toLowerCase().split(":")[0].trim();
}

export function allowedAdminHosts(
  env: Record<string, string | undefined> = process.env
): string[] {
  return (env.ADMIN_HOSTS ?? "ad.mewmax.xyz")
    .split(",")
    .map((h) => normaliseHost(h))
    .filter(Boolean);
}

export function adminHostEnforced(
  env: Record<string, string | undefined> = process.env
): boolean {
  if (env.ADMIN_HOST_ENFORCEMENT === "off") return false;
  return true;
}

export function isAdminHost(
  host: string | null | undefined,
  env: Record<string, string | undefined> = process.env
): boolean {
  const h = normaliseHost(host);
  if (!h) return false;
  const allowed = allowedAdminHosts(env);
  if (allowed.length > 0) return allowed.includes(h);
  // No explicit list: any ad.* host qualifies once enforcement is on.
  return h.startsWith("ad.");
}

/** True when this /kv2 request may proceed. */
export function kv2Allowed(
  host: string | null | undefined,
  env: Record<string, string | undefined> = process.env
): boolean {
  if (!adminHostEnforced(env)) return true; // emergency escape only
  return isAdminHost(host, env);
}
