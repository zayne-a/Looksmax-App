import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isAdminHost, normaliseHost } from "./admin-host.ts";
import {
  ALL_PERMISSIONS,
  actorFromModSession,
  hasPermission,
  type Actor,
  type Permission,
} from "./team-access.ts";

/**
 * Server-side admin gate (updated 2026-12-30 for team access).
 * Owner: Supabase bearer + profiles.is_admin, only on the admin
 * host (ad.mewmax.xyz). Mods: server session cookie from the
 * main-domain team path, only on the main host, and only with the
 * exact permission the route asks for. Callers answer 404 for
 * every failure, so nothing reveals which check failed.
 */

export function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export type AdminClient = NonNullable<ReturnType<typeof serviceClient>>;

export interface AdminAuth {
  admin: AdminClient;
  userId: string;
  actor: Actor;
}

function requestHost(req: Request): string {
  return normaliseHost(
    req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  );
}

function isLocalHost(host: string): boolean {
  return host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
}

async function ownerActor(
  req: Request,
  admin: AdminClient
): Promise<AdminAuth | null> {
  const host = requestHost(req);
  if (!isAdminHost(host) && !isLocalHost(host)) return null;
  const authHeader = req.headers.get("authorization") ?? "";
  const tok = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!tok || tok === "mod-session") return null;
  try {
    const { data: userData } = await admin.auth.getUser(tok);
    const user = userData?.user;
    if (!user?.id) return null;
    const { data: profile } = await admin
      .from("profiles")
      .select("is_admin, email")
      .eq("id", user.id)
      .single();
    if (!profile || profile.is_admin !== true) return null;
    const email =
      (typeof profile.email === "string" && profile.email) ||
      user.email ||
      "owner";
    return {
      admin,
      userId: user.id,
      actor: {
        kind: "owner",
        id: user.id,
        name: "Owner",
        email,
        permissions: ALL_PERMISSIONS,
      },
    };
  } catch {
    return null;
  }
}

async function modActor(
  req: Request,
  admin: AdminClient
): Promise<AdminAuth | null> {
  const host = requestHost(req);
  if (isAdminHost(host) && !isLocalHost(host)) return null;
  const actor = await actorFromModSession(req);
  if (!actor) return null;
  return { admin, userId: actor.id, actor };
}

/** Any authenticated admin actor (owner or mod), no permission check. */
export async function requireActor(req: Request): Promise<AdminAuth | null> {
  const admin = serviceClient();
  if (!admin) return null;
  return (await modActor(req, admin)) ?? (await ownerActor(req, admin));
}

/**
 * Require one permission (or any of a list). No permission argument
 * means owner only, preserving the old behaviour for routes that
 * have not been mapped yet.
 */
export async function requireAdmin(
  req: Request,
  permission?: Permission | Permission[]
): Promise<AdminAuth | null> {
  const auth = await requireActor(req);
  if (!auth) return null;
  if (!permission) return auth.actor.kind === "owner" ? auth : null;
  const wanted = Array.isArray(permission) ? permission : [permission];
  return wanted.some((p) => hasPermission(auth.actor, p)) ? auth : null;
}
