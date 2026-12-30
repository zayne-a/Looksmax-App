import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isAdminHost, normaliseHost } from "@/lib/admin-host";
import { landingPathForPermissions } from "@/lib/admin-landing";
import {
  MOD_COOKIE,
  audit,
  clientIp,
  createSession,
  findByPathAndEmail,
  listAudit,
  normaliseEmail,
  normaliseTeamPath,
  randomUUID,
  saveInvite,
  saveMember,
  type TeamMember,
} from "@/lib/team-access";


/**
 * Mod code login on the main domain. Owner-chosen path + invited
 * email + six-digit Supabase Auth email code. Responses never reveal
 * whether an email or path is invited. Success creates a revocable
 * server session cookie for the filtered /admin dashboard.
 */

function anonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, { auth: { persistSession: false } });
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

/**
 * Root cause of the link-instead-of-code email (30 Dec 2026): with
 * shouldCreateUser:true, a brand-new invited email makes Supabase
 * send the "Confirm sign up" template, which contains a confirmation
 * LINK, not {{ .Token }}. Fix: the owner already invited this email,
 * so pre-create and email-confirm the auth user server-side first.
 * signInWithOtp then always takes the existing-user "Magic link or
 * OTP" template, which must contain {{ .Token }} and no link (see
 * docs/supabase-team-login-email.html, applied to BOTH templates).
 */
async function ensureConfirmedAuthUser(email: string): Promise<boolean> {
  const admin = serviceClient();
  if (!admin) return false;
  const { error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { mewmax_team_invited: true },
  });
  if (!error) return true;
  // Already exists: confirm it if it is still unconfirmed, so the
  // next OTP request cannot fall back to the Confirm sign up link.
  for (let page = 1; page <= 10; page++) {
    const { data, error: listError } = await admin.auth.admin.listUsers({
      page,
      perPage: 200,
    });
    if (listError || !data?.users?.length) return false;
    const existing = data.users.find(
      (u) => u.email?.toLowerCase() === email
    );
    if (existing) {
      if (existing.email_confirmed_at) return true;
      const { error: updateError } =
        await admin.auth.admin.updateUserById(existing.id, {
          email_confirm: true,
        });
      return !updateError;
    }
    if (data.users.length < 200) return false;
  }
  return false;
}

function mainHostOnly(req: Request): boolean {
  const host = normaliseHost(
    req.headers.get("x-forwarded-host") ?? req.headers.get("host")
  );
  return !isAdminHost(host) || host === "localhost" || host === "127.0.0.1";
}

export async function POST(req: Request) {
  if (!mainHostOnly(req))
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const action = String(body.action ?? "");
  const path = normaliseTeamPath(body.path);
  const email = normaliseEmail(body.email);
  const ip = clientIp(req);
  if (!path || !email)
    return NextResponse.json({ error: "Enter your invited email." }, { status: 400 });

  // Shared path: many mods can use /admin-v1; match this email only.
  const { member: matchedMember, invite: matchedInvite } =
    await findByPathAndEmail(path, email);

  if (action === "request") {
    // Generic success either way: no oracle for invited emails.
    if (matchedMember || matchedInvite) {
      const recent = (await listAudit(300)).filter(
        (a) =>
          a.action === "team.login_request" &&
          a.target === email &&
          Date.now() - new Date(a.at).getTime() < 3600000
      );
      if (recent.length >= 5) {
        return NextResponse.json(
          { error: "Too many codes requested. Wait an hour and try again." },
          { status: 429 }
        );
      }
      const sb = anonClient();
      if (sb && (await ensureConfirmedAuthUser(email))) {
        // Code only: existing confirmed user, no redirect, so no
        // magic-link/confirm URL is generated for the template.
        await sb.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false },
        });
      }
      await audit(email, "team.login_request", email, `/${path}`, ip);
    }
    return NextResponse.json({
      ok: true,
      message: "If that email is invited, a code is on its way.",
    });
  }

  if (action === "verify") {
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^\d{6,10}$/.test(code))
      return NextResponse.json({ error: "Enter the code from your email." }, { status: 400 });
    if (!matchedMember && !matchedInvite) {
      await audit(email, "team.login_failed", email, `/${path} · not invited`, ip);
      return NextResponse.json({ error: "That code did not work." }, { status: 401 });
    }
    const sb = anonClient();
    if (!sb)
      return NextResponse.json({ error: "Login unavailable." }, { status: 503 });
    const { data, error } = await sb.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });
    if (error || !data.user || data.user.email?.toLowerCase() !== email) {
      await audit(email, "team.login_failed", email, `/${path} · bad code`, ip);
      return NextResponse.json({ error: "That code did not work." }, { status: 401 });
    }

    let activeMember: TeamMember;
    if (matchedMember) {
      activeMember = {
        ...matchedMember,
        lastLoginAt: new Date().toISOString(),
        supabaseUserId: data.user.id,
      };
    } else {
      activeMember = {
        id: randomUUID(),
        name: matchedInvite!.name,
        email,
        path,
        permissions: matchedInvite!.permissions,
        status: "active",
        createdAt: new Date().toISOString(),
        createdBy: matchedInvite!.createdBy,
        lastLoginAt: new Date().toISOString(),
        supabaseUserId: data.user.id,
      };
      await saveInvite({ ...matchedInvite!, status: "accepted" });
    }
    if (!(await saveMember(activeMember)))
      return NextResponse.json({ error: "Login unavailable." }, { status: 503 });

    const remember = body.remember !== false;
    const { token } = await createSession(activeMember, req, remember);
    await audit(email, "team.login", email, `/${path}`, ip);
    const res = NextResponse.json({ ok: true, redirect: landingPathForPermissions(activeMember.permissions) });
    res.cookies.set(MOD_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: (remember ? 30 : 1) * 86400,
    });
    return res;
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
