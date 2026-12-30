import { NextResponse } from "next/server";
import { requireActor } from "@/lib/admin-api";
import {
  MOD_COOKIE,
  audit,
  clientIp,
  deleteSessionToken,
  modTokenFromRequest,
} from "@/lib/team-access";


export async function GET(req: Request) {
  const auth = await requireActor(req);
  if (!auth) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(
    { actor: auth.actor },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/** Mod sign out: kill the server session and clear the cookie. */
export async function POST(req: Request) { return DELETE(req); }

export async function DELETE(req: Request) {
  const auth = await requireActor(req);
  const token = modTokenFromRequest(req);
  if (token) await deleteSessionToken(token);
  if (auth?.actor.kind === "mod") {
    await audit(auth.actor.email, "team.logout", auth.actor.email, "", clientIp(req));
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(MOD_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
