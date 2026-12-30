import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-api";
import { isOwnerAdminEmail } from "@/lib/admin";

/**
 * /api/admin/users — the user directory behind /admin/users
 * (2026-10-22). Search profiles by email or full Account ID and
 * manage the admin flag.
 * Pro grant/revoke stays in /api/admin/pro (same semantics, reused
 * by the page). Same auth as /api/admin/content: Bearer JWT →
 * requireAdmin → service-role writes.
 *
 * Deliberately NOT here: user deletion and suspend. Deletion is
 * destructive and irreversible; suspend only means something with
 * login enforcement behind it, which is a separate build.
 */

function forbidden() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

interface DirectoryRow {
  id: string;
  email: string | null;
  created_at: string;
  is_premium: boolean;
  is_admin: boolean;
  is_owner: boolean;
  scan_count: number;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** GET ?q=<email substring or full Account ID> — up to 50 profiles,
 *  newest first, each with its real scan count. Empty q returns the
 *  newest 50. A full Account ID matches that exact profile, which
 *  is how guest accounts (no email) are found. */
export async function GET(req: Request) {
  const auth = await requireAdmin(req, ["users.view", "users.manage"]);
  if (!auth) return forbidden();
  const { admin } = auth;

  const detailId = (new URL(req.url).searchParams.get("detail") ?? "").trim();
  if (detailId) return userDetail(admin, detailId);

  const q = (new URL(req.url).searchParams.get("q") ?? "")
    .trim()
    .slice(0, 100);

  let query = admin
    .from("profiles")
    .select("id, email, created_at, is_premium, is_admin")
    .order("created_at", { ascending: false })
    .limit(50);
  if (q && UUID_RE.test(q)) query = query.eq("id", q.toLowerCase());
  else if (q) query = query.ilike("email", `%${q}%`);

  const { data: profiles, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: "Could not load users" },
      { status: 500 }
    );
  }
  const rows = (profiles ?? []) as DirectoryRow[];
  if (rows.length === 0) return NextResponse.json({ users: [] });

  // Real scan counts for exactly these users, tallied in JS.
  const counts = new Map<string, number>();
  const { data: scanRows } = await admin
    .from("scans")
    .select("user_id")
    .in(
      "user_id",
      rows.map((r) => r.id)
    )
    .limit(20000);
  for (const s of scanRows ?? []) {
    const uid = s.user_id as string;
    counts.set(uid, (counts.get(uid) ?? 0) + 1);
  }

  return NextResponse.json({
    users: rows.map((r) => ({
      ...r,
      is_owner: isOwnerAdminEmail(r.email ?? ""),
      scan_count: counts.get(r.id) ?? 0,
    })),
  });
}

interface AdminBody {
  userId?: unknown;
  admin?: unknown;
}

/** POST { userId, admin } — make/remove admin on a NON-owner
 *  profile. Guards: owners are untouchable; you cannot remove your
 *  own admin; the last remaining admin cannot be removed. Only the
 *  is_admin flag changes here — premium is managed via /api/admin/pro. */
export async function POST(req: Request) {
  const auth = await requireAdmin(req, "users.manage");
  if (!auth) return forbidden();
  const { admin } = auth;

  let body: AdminBody;
  try {
    body = (await req.json()) as AdminBody;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const userId = typeof body.userId === "string" ? body.userId : "";
  const makeAdmin = body.admin === true;
  if (!userId || typeof body.admin !== "boolean") {
    return NextResponse.json(
      { error: "Expected { userId, admin: boolean }" },
      { status: 400 }
    );
  }

  const { data: target } = await admin
    .from("profiles")
    .select("id, email, is_admin")
    .eq("id", userId)
    .maybeSingle();
  if (!target?.id) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (isOwnerAdminEmail((target.email as string) ?? "")) {
    return NextResponse.json(
      {
        error:
          "Owner admins are untouchable — their access is permanent by design.",
      },
      { status: 400 }
    );
  }

  if (!makeAdmin) {
    if (userId === auth.userId) {
      return NextResponse.json(
        { error: "You can't remove your own admin access." },
        { status: 400 }
      );
    }
    if (target.is_admin === true) {
      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_admin", true);
      if ((count ?? 0) <= 1) {
        return NextResponse.json(
          {
            error:
              "That's the last admin account — removing it would lock everyone out of this panel.",
          },
          { status: 400 }
        );
      }
    }
  }

  const { error } = await admin
    .from("profiles")
    .update({ is_admin: makeAdmin })
    .eq("id", userId);
  if (error) {
    return NextResponse.json(
      { error: "Could not update the admin flag" },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, userId, admin: makeAdmin });
}

/** GET ?detail=<Account ID> — full operational detail for one user.
 *  Real rows only; anything not collected yet returns null so the
 *  drawer can say "not collected yet" instead of inventing data. */
async function userDetail(
  admin: NonNullable<ReturnType<typeof import("@/lib/admin-api").serviceClient>>,
  id: string
) {
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid Account ID" }, { status: 400 });
  }
  const uid = id.toLowerCase();
  const count = async (table: string, extra?: (q: any) => any) => {
    let q = admin.from(table).select("id", { count: "exact", head: true }).eq("user_id", uid);
    if (extra) q = extra(q);
    const { count: c, error } = await q;
    return error ? null : (c ?? 0);
  };

  const [profileRes, authRes, scansRes, activityRes, grantsRes, coachRes] =
    await Promise.all([
      admin.from("profiles").select("id, email, created_at, is_premium, is_admin, active_plan_id").eq("id", uid).maybeSingle(),
      admin.auth.admin.getUserById(uid).catch(() => ({ data: { user: null } })),
      admin.from("scans").select("id, created_at, overall_score").eq("user_id", uid).order("created_at", { ascending: false }).limit(10),
      admin.from("user_activity").select("*").eq("user_id", uid).maybeSingle(),
      admin.from("pro_grants").select("email, user_id, granted_by, created_at").or(`user_id.eq.${uid}`),
      admin.from("coach_profiles").select("user_id, updated_at").eq("user_id", uid).maybeSingle(),
    ]);

  const profile = profileRes.data;
  if (!profile) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const authUser = authRes.data?.user ?? null;

  const [scanCount, coachMessages, dailyLogs, checkins, plans] = await Promise.all([
    count("scans"),
    count("chat_messages", (q) => q.eq("role", "user")),
    count("daily_logs"),
    count("checkins"),
    count("plans"),
  ]);

  return NextResponse.json({
    detail: {
      id: profile.id,
      email: profile.email,
      is_premium: profile.is_premium,
      is_admin: profile.is_admin,
      is_owner: isOwnerAdminEmail(profile.email ?? ""),
      active_plan_id: profile.active_plan_id ?? null,
      profile_created_at: profile.created_at,
      auth: authUser
        ? {
            created_at: authUser.created_at,
            last_sign_in_at: authUser.last_sign_in_at ?? null,
            providers: (authUser.identities ?? []).map((i) => i.provider),
            is_anonymous: Boolean((authUser as { is_anonymous?: boolean }).is_anonymous),
          }
        : null,
      activity: activityRes.data ?? null,
      counts: {
        scans: scanCount,
        coach_messages: coachMessages,
        daily_logs: dailyLogs,
        checkins,
        plans,
      },
      recent_scans: scansRes.data ?? [],
      pro_grants: grantsRes.data ?? [],
      coach_profile_updated_at: coachRes.data?.updated_at ?? null,
    },
  });
}
