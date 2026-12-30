import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import {
  storeDelete,
  storeGetJson,
  storeList,
  storeListJson,
  storePutJson,
} from "./private-store.ts";

/**
 * Team access (2026-12-30): owner stays on ad.mewmax.xyz. Mods sign
 * in on the main domain at an owner-chosen path (for example
 * mewmax.xyz/admin-v1) with an emailed six-digit code (Supabase Auth
 * OTP), then use the same /admin dashboard filtered by granular
 * permissions. State lives in the private R2 bucket, server-side
 * only. Sessions are server records: revoke kills them instantly.
 */

export const MOD_COOKIE = "mewmax_mod_session";

export const PERMISSION_CATALOG = [
  { id: "overview.view", label: "Overview and analytics", group: "Command" },
  { id: "users.view", label: "View users", group: "Users" },
  { id: "users.manage", label: "Grant or revoke Pro, promote admins", group: "Users" },
  { id: "approvals.view", label: "View portal approvals", group: "Approvals" },
  { id: "approvals.decide", label: "Approve or reject submissions", group: "Approvals" },
  { id: "posts.view", label: "View forum posts", group: "Posts" },
  { id: "posts.delete", label: "Delete forum posts and comments", group: "Posts" },
  { id: "blogs.view", label: "View blogs only (cannot create)", group: "Blogs" },
  { id: "blogs.edit", label: "Create and edit blog drafts", group: "Blogs" },
  { id: "blogs.publish", label: "Publish and schedule blog posts", group: "Blogs" },
  { id: "blogs.delete", label: "Trash and delete blog posts", group: "Blogs" },
  { id: "content.view", label: "View content and funnel media", group: "Content" },
  { id: "content.edit", label: "Edit content, pages and links", group: "Content" },
  { id: "content.delete", label: "Delete content, pages and links", group: "Content" },
  { id: "themes.view", label: "View themes", group: "Themes" },
  { id: "themes.publish", label: "Apply and roll back themes", group: "Themes" },
  { id: "settings.view", label: "View app settings", group: "Settings" },
  { id: "settings.edit", label: "Edit app settings, engine and coupons", group: "Settings" },
  { id: "android.view", label: "Android preview", group: "System" },
  { id: "team.manage", label: "Manage team access", group: "Team" },
] as const;

export type Permission = (typeof PERMISSION_CATALOG)[number]["id"];
const PERMISSION_SET = new Set<string>(PERMISSION_CATALOG.map((p) => p.id));
export const ALL_PERMISSIONS = PERMISSION_CATALOG.map((p) => p.id) as Permission[];

export function cleanPermissions(input: unknown): Permission[] {
  if (!Array.isArray(input)) return [];
  return [...new Set(input.filter((p): p is Permission => typeof p === "string" && PERMISSION_SET.has(p)))];
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  path: string;
  permissions: Permission[];
  status: "active" | "revoked";
  createdAt: string;
  createdBy: string;
  lastLoginAt: string | null;
  supabaseUserId: string | null;
}

export interface TeamInvite {
  id: string;
  name: string;
  email: string;
  path: string;
  permissions: Permission[];
  status: "pending" | "accepted" | "cancelled" | "expired";
  createdAt: string;
  expiresAt: string;
  createdBy: string;
}

export interface TeamSession {
  id: string;
  memberId: string;
  email: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  ip: string | null;
  userAgent: string | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
  ip: string | null;
}

export interface Actor {
  kind: "owner" | "mod";
  id: string;
  name: string;
  email: string;
  permissions: Permission[];
  path?: string;
}

const memberKey = (id: string) => `admin-state/members/${id}.json`;
const inviteKey = (id: string) => `admin-state/invites/${id}.json`;
const sessionKey = (tokenHash: string) => `admin-state/sessions/${tokenHash}.json`;

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export function normaliseEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160 ? email : null;
}

const RESERVED_PATHS = new Set([
  "admin", "api", "kv2", "login", "signup", "blog", "learn", "guides",
  "vault", "creator", "calculators", "faq", "about", "contact", "privacy",
  "terms", "cookies", "scan", "quiz", "paywall", "plan", "coach", "portal",
  "dashboard", "app", "start", "go", "reset-password", "how-the-scan-works",
  "why-ascend", "why-us", "worth-it", "sitemap.xml", "robots.txt",
  "favicon.ico", "icon.svg", "logo.svg", "manifest.webmanifest",
]);

export function normaliseTeamPath(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const path = input.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(path)) return null;
  if (RESERVED_PATHS.has(path)) return null;
  return path;
}

export async function listMembers(): Promise<TeamMember[]> {
  const rows = await storeListJson<TeamMember>("admin-state/members/");
  return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function listInvites(): Promise<TeamInvite[]> {
  const rows = await storeListJson<TeamInvite>("admin-state/invites/");
  const now = Date.now();
  return rows
    .map((r) =>
      r.status === "pending" && new Date(r.expiresAt).getTime() < now
        ? { ...r, status: "expired" as const }
        : r
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listSessions(): Promise<TeamSession[]> {
  const rows = await storeListJson<TeamSession>("admin-state/sessions/");
  const now = Date.now();
  return rows
    .filter((s) => new Date(s.expiresAt).getTime() > now)
    .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt));
}

export async function listAudit(limit = 200): Promise<AuditEntry[]> {
  const keys = (await storeList("admin-state/audit/")).filter((k) => k.endsWith(".json"));
  const recent = keys.sort().slice(-limit);
  const rows = await Promise.all(recent.map((k) => storeGetJson<AuditEntry>(k)));
  return rows
    .filter((r): r is AuditEntry => r !== null)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function audit(
  actorEmail: string,
  action: string,
  target: string,
  detail = "",
  ip: string | null = null
): Promise<void> {
  const at = new Date().toISOString();
  const id = randomUUID();
  const entry: AuditEntry = { id, at, actorEmail, action, target, detail, ip };
  await storePutJson(`admin-state/audit/${at.replace(/[:.]/g, "-")}-${id}.json`, entry).catch(
    () => false
  );
}

export async function saveMember(member: TeamMember): Promise<boolean> {
  return storePutJson(memberKey(member.id), member);
}

export async function saveInvite(invite: TeamInvite): Promise<boolean> {
  return storePutJson(inviteKey(invite.id), invite);
}

/** One chosen path serves every invited mod (e.g. /admin-v1 for the
 *  whole team). Identity is path + invited email, never path alone. */
export async function findByPath(path: string): Promise<{
  member: TeamMember | null;
  invite: TeamInvite | null;
}> {
  const [members, invites] = await Promise.all([listMembers(), listInvites()]);
  return {
    member: members.find((m) => m.path === path && m.status === "active") ?? null,
    invite:
      invites.find((i) => i.path === path && i.status === "pending") ?? null,
  };
}

export async function findByPathAndEmail(
  path: string,
  email: string
): Promise<{ member: TeamMember | null; invite: TeamInvite | null }> {
  const [members, invites] = await Promise.all([listMembers(), listInvites()]);
  return {
    member:
      members.find(
        (m) => m.path === path && m.email === email && m.status === "active"
      ) ?? null,
    invite:
      invites.find(
        (i) => i.path === path && i.email === email && i.status === "pending"
      ) ?? null,
  };
}

export async function createSession(
  member: TeamMember,
  req: Request,
  remember: boolean
): Promise<{ token: string; session: TeamSession }> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const session: TeamSession = {
    id: randomUUID(),
    memberId: member.id,
    email: member.email,
    createdAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + (remember ? 30 : 1) * 86400000).toISOString(),
    ip: clientIp(req),
    userAgent: req.headers.get("user-agent")?.slice(0, 240) ?? null,
  };
  await storePutJson(sessionKey(hashToken(token)), session);
  return { token, session };
}

export function clientIp(req: Request): string | null {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return req.headers.get("x-real-ip")?.slice(0, 64) ?? null;
}

export function modTokenFromRequest(req: Request): string | null {
  const cookie = req.headers.get("cookie") ?? "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === MOD_COOKIE) {
      const value = decodeURIComponent(rest.join("=") || "");
      return value.length >= 32 ? value : null;
    }
  }
  return null;
}

/** Resolve a mod session cookie to a live actor, or null. Revoked
 *  members and expired sessions die here on every request. */
export async function actorFromModSession(req: Request): Promise<Actor | null> {
  const token = modTokenFromRequest(req);
  if (!token) return null;
  const session = await storeGetJson<TeamSession>(sessionKey(hashToken(token)));
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) return null;
  const member = await storeGetJson<TeamMember>(memberKey(session.memberId));
  if (!member || member.status !== "active") return null;
  // Touch lastSeen at most every five minutes.
  if (Date.now() - new Date(session.lastSeenAt).getTime() > 300_000) {
    session.lastSeenAt = new Date().toISOString();
    void storePutJson(sessionKey(hashToken(token)), session).catch(() => false);
  }
  return {
    kind: "mod",
    id: member.id,
    name: member.name,
    email: member.email,
    permissions: member.permissions,
    path: member.path,
  };
}

export async function endMemberSessions(memberId: string): Promise<number> {
  const keys = (await storeList("admin-state/sessions/")).filter((k) => k.endsWith(".json"));
  let ended = 0;
  await Promise.all(
    keys.map(async (key) => {
      const session = await storeGetJson<TeamSession>(key);
      if (session?.memberId === memberId) {
        if (await storeDelete(key)) ended++;
      }
    })
  );
  return ended;
}

export async function deleteSessionToken(token: string): Promise<void> {
  await storeDelete(sessionKey(hashToken(token))).catch(() => false);
}

export function hasPermission(actor: Actor, permission: Permission): boolean {
  return actor.kind === "owner" || actor.permissions.includes(permission);
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export { randomUUID };
