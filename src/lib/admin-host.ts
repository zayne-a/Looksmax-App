/**
 * Host-based admin entry (Zayne, 2026-12-25): /kv2 lives only on
 * the admin subdomain, ad.<domain>. Main public host returns 404
 * once enforcement is on.
 *
 * Safe transition: ad.<domain> does not exist yet (current host is
 * looksmax-app-ten.vercel.app, which cannot have an ad. subdomain),
 * so enforcement stays OFF until ADMIN_HOSTS is configured with the
 * real admin host. The moment ADMIN_HOSTS is set, or
 * ADMIN_HOST_ENFORCEMENT=on, main-host /kv2 404s. This prevents
 * locking the owner out before DNS exists. See docs/admin-domain.md.
 */
export function normaliseHost(host: string | null | undefined): string {
  return (host ?? "").toLowerCase().split(":")[0].trim();
}

export function allowedAdminHosts(
  env: Record<string, string | undefined> = process.env
): string[] {
  return (env.ADMIN_HOSTS ?? "")
    .split(",")
    .map((h) => normaliseHost(h))
    .filter(Boolean);
}

export function adminHostEnforced(
  env: Record<string, string | undefined> = process.env
): boolean {
  return (
    env.ADMIN_HOST_ENFORCEMENT === "on" || allowedAdminHosts(env).length > 0
  );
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
  if (!adminHostEnforced(env)) return true; // transition state
  return isAdminHost(host, env);
}
