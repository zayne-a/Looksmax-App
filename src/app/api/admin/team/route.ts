import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-api";
import { readSiteContent } from "@/lib/site-content-store";
import {
  PERMISSION_CATALOG,
  audit,
  cleanPermissions,
  clientIp,
  endMemberSessions,
  listAudit,
  listInvites,
  listMembers,
  listSessions,
  normaliseEmail,
  normaliseTeamPath,
  randomUUID,
  saveInvite,
  saveMember,
  type TeamInvite,
  type TeamMember,
} from "@/lib/team-access";
import { sendTeamInviteEmail } from "@/lib/team-invite-email";


const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function GET(req: Request) {
  const auth = await requireAdmin(req, "team.manage");
  if (!auth) return notFound();
  const [members, invites, sessions, auditLog] = await Promise.all([
    listMembers(),
    listInvites(),
    listSessions(),
    listAudit(),
  ]);
  return NextResponse.json(
    {
      members,
      invites,
      sessions,
      audit: auditLog,
      catalog: PERMISSION_CATALOG,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, "team.manage");
  if (!auth) return notFound();
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request");
  }
  const action = String(body.action ?? "");
  const ip = clientIp(req);
  const [members, invites] = await Promise.all([listMembers(), listInvites()]);

  // One chosen path (e.g. /admin-v1) works for every invited mod:
  // sharing it across members and invites is intended. Only a real
  // public page or shortcut link on that slug conflicts.
  const pathTaken = async (path: string) => {
    const content = await readSiteContent(auth.admin).catch(() => null);
    if (content?.pages.some((p) => p.slug === path)) return true;
    if (content?.links.some((l) => l.slug === path)) return true;
    return false;
  };

  if (action === "invite") {
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const email = normaliseEmail(body.email);
    const path = normaliseTeamPath(body.path);
    const permissions = cleanPermissions(body.permissions);
    if (!name) return bad("Name is required.");
    if (!email) return bad("A valid email is required.");
    if (!path) return bad("Path must be 3-41 letters, numbers or dashes, and not a reserved route.");
    if (auth.actor.kind === "mod" && permissions.includes("team.manage"))
      return bad("Only the owner can grant team management.");
    if (members.some((m) => m.email === email && m.status === "active"))
      return bad("That email is already an active mod. Edit their access instead.");
    if (invites.some((i) => i.email === email && i.status === "pending"))
      return bad("That email already has a pending invite.");
    if (await pathTaken(path)) return bad(`/${path} is already in use. Choose another path.`);
    const now = new Date();
    const invite: TeamInvite = {
      id: randomUUID(),
      name,
      email,
      path,
      permissions,
      status: "pending",
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 24 * 3600000).toISOString(),
      createdBy: auth.actor.email,
    };
    if (!(await saveInvite(invite)))
      return NextResponse.json({ error: "Could not save invite. Private storage unavailable." }, { status: 503 });
    await audit(auth.actor.email, "team.invite", email, `/${path} · ${permissions.join(", ") || "no permissions"}`, ip);
    // Confirmation email to the mod: exact door, permissions, steps.
    // Invite stays saved even if email fails; owner sees the truth.
    const emailResult = await sendTeamInviteEmail(invite);
    await audit(
      auth.actor.email,
      emailResult.sent ? "team.invite_email_sent" : "team.invite_email_failed",
      email,
      emailResult.sent ? `/${path}` : emailResult.error,
      ip
    );
    return NextResponse.json({
      ok: true,
      invite,
      loginUrl: `https://mewmax.xyz/${path}`,
      email: emailResult,
    });
  }

  if (action === "update") {
    const member = members.find((m) => m.id === body.memberId);
    if (!member) return bad("Mod not found.");
    if (auth.actor.kind === "mod" && member.id === auth.actor.id)
      return bad("You cannot change your own access.");
    const name =
      typeof body.name === "string" && body.name.trim()
        ? body.name.trim().slice(0, 80)
        : member.name;
    const path = body.path === undefined ? member.path : normaliseTeamPath(body.path);
    if (!path) return bad("Path is invalid or reserved.");
    if (path !== member.path && (await pathTaken(path)))
      return bad(`/${path} is already in use. Choose another path.`);
    const permissions =
      body.permissions === undefined ? member.permissions : cleanPermissions(body.permissions);
    if (auth.actor.kind === "mod" && permissions.includes("team.manage"))
      return bad("Only the owner can grant team management.");
    const next: TeamMember = { ...member, name, path, permissions };
    if (!(await saveMember(next)))
      return NextResponse.json({ error: "Could not save access." }, { status: 503 });
    await audit(auth.actor.email, "team.update", member.email, `/${path} · ${permissions.join(", ") || "no permissions"}`, ip);
    return NextResponse.json({ ok: true, member: next });
  }

  if (action === "revoke") {
    const member = members.find((m) => m.id === body.memberId);
    if (!member) return bad("Mod not found.");
    if (auth.actor.kind === "mod" && member.id === auth.actor.id)
      return bad("You cannot revoke yourself.");
    const next: TeamMember = { ...member, status: "revoked" };
    if (!(await saveMember(next)))
      return NextResponse.json({ error: "Could not revoke access." }, { status: 503 });
    const ended = await endMemberSessions(member.id);
    await audit(auth.actor.email, "team.revoke", member.email, `${ended} session(s) ended`, ip);
    return NextResponse.json({ ok: true, member: next, sessionsEnded: ended });
  }

  if (action === "restore") {
    const member = members.find((m) => m.id === body.memberId);
    if (!member) return bad("Mod not found.");
    if (await pathTaken(member.path))
      return bad(`/${member.path} is now in use. Change the path first.`);
    const next: TeamMember = { ...member, status: "active" };
    if (!(await saveMember(next)))
      return NextResponse.json({ error: "Could not restore access." }, { status: 503 });
    await audit(auth.actor.email, "team.restore", member.email, `/${member.path}`, ip);
    return NextResponse.json({ ok: true, member: next });
  }

  if (action === "endSessions") {
    const member = members.find((m) => m.id === body.memberId);
    if (!member) return bad("Mod not found.");
    const ended = await endMemberSessions(member.id);
    await audit(auth.actor.email, "team.end_sessions", member.email, `${ended} session(s) ended`, ip);
    return NextResponse.json({ ok: true, sessionsEnded: ended });
  }

  if (action === "resendInvite") {
    const invite = invites.find((i) => i.id === body.inviteId);
    if (!invite) return bad("Invite not found.");
    if (invite.status !== "pending")
      return bad("Only a pending invite can be resent. Send a fresh invite.");
    const emailResult = await sendTeamInviteEmail(invite);
    await audit(
      auth.actor.email,
      emailResult.sent ? "team.invite_email_sent" : "team.invite_email_failed",
      invite.email,
      emailResult.sent ? `/${invite.path} · resend` : emailResult.error,
      ip
    );
    return NextResponse.json({ ok: true, invite, email: emailResult });
  }

  if (action === "cancelInvite") {
    const invite = invites.find((i) => i.id === body.inviteId);
    if (!invite) return bad("Invite not found.");
    const next: TeamInvite = { ...invite, status: "cancelled" };
    if (!(await saveInvite(next)))
      return NextResponse.json({ error: "Could not cancel invite." }, { status: 503 });
    await audit(auth.actor.email, "team.cancel_invite", invite.email, `/${invite.path}`, ip);
    return NextResponse.json({ ok: true, invite: next });
  }

  return bad("Unknown action");
}
