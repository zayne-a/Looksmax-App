import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isAdminHost, normaliseHost } from "@/lib/admin-host";
import {
  MOD_COOKIE,
  audit,
  clientIp,
  createSession,
  findByPath,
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

  const { member, invite } = await findByPath(path);
  const matchedMember = member?.email === email ? member : null;
  const matchedInvite = invite?.email === email ? invite : null;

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
      if (sb) {
        await sb.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true,
            emailRedirectTo: `https://mewmax.xyz/${path}`,
          },
        });
      }
      await audit(email, "team.login_request", email, `/${path}`, ip);
    }
    return NextResponse.json({
      ok: true,
      message: "If that email is invited, a six-digit code is on its way.",
    });
  }

  if (action === "verify") {
    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^\d{6}$/.test(code))
      return NextResponse.json({ error: "Enter the six-digit code." }, { status: 400 });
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
    const res = NextResponse.json({ ok: true, redirect: "/admin" });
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
