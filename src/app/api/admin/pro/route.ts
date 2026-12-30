import { NextResponse } from "next/server";
import { requireAdmin, type AdminClient } from "@/lib/admin-api";
import { OWNER_ADMIN_EMAILS, isOwnerAdminEmail } from "@/lib/admin";

/**
 * /api/admin/pro — owner-admin roster + Pro grants (2026-10-22,
 * Zayne's rule; Account ID grants added 2026-12-26). The owner
 * admins can grant Pro to any other email OR to a full Account ID
 * (the profiles UUID the app shows truncated and copies in full).
 * The Account ID only locates the account, it never proves
 * ownership. Grants live in public.pro_grants (service-role only);
 * the profiles INSERT trigger applies an email grant automatically
 * at signup, and POST here applies a grant immediately when the
 * account already exists. Owner admins can never be revoked.
 *
 * Migration tolerance: pro_grants gains a user_id column in
 * supabase/migrations/2026-12-26-pro-grants-account-id.sql. Until
 * that DDL is applied in the Supabase SQL editor, this route still
 * works live: an Account ID grant flips profiles.is_premium right
 * away, an account with an email also gets its email grant row
 * recorded, and only a guest (no email) grant has no durable row
 * yet (recorded: false in the response). No fake emails are ever
 * written. Once the column exists, every grant is recorded and
 * listed/revoked exactly like an email grant.
 *
 * Auth is the exact /api/admin/content pattern: Bearer JWT →
 * requireAdmin (profile is_admin === true) → service-role writes.
 * Non-admins get a flat 404.
 */

function forbidden() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** Normalise + validate an email from a request body. Null = invalid. */
function validEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const email = v.trim().toLowerCase();
  if (email.length < 3 || email.length > 254) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Normalise + validate a full Account ID. Null = invalid. */
function validAccountId(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const id = v.trim().toLowerCase();
  return UUID_RE.test(id) ? id : null;
}

interface GrantBody {
  email?: unknown;
  accountId?: unknown;
}

async function readBody(
  req: Request
): Promise<{ email: string | null; accountId: string | null }> {
  let body: GrantBody;
  try {
    body = (await req.json()) as GrantBody;
  } catch {
    return { email: null, accountId: null };
  }
  return {
    email: validEmail(body.email),
    accountId: validAccountId(body.accountId),
  };
}

interface ProfileRow {
  id: string;
  email: string | null;
  is_admin: boolean;
}

async function profileById(
  admin: AdminClient,
  id: string
): Promise<ProfileRow | null> {
  const { data } = await admin
    .from("profiles")
    .select("id, email, is_admin")
    .eq("id", id)
    .maybeSingle();
  if (!data?.id) return null;
  return {
    id: data.id as string,
    email: typeof data.email === "string" ? data.email.toLowerCase() : null,
    is_admin: data.is_admin === true,
  };
}

async function profileByEmail(
  admin: AdminClient,
  email: string
): Promise<ProfileRow | null> {
  const { data } = await admin
    .from("profiles")
    .select("id, email, is_admin")
    .eq("email", email)
    .maybeSingle();
  if (!data?.id) return null;
  return {
    id: data.id as string,
    email: typeof data.email === "string" ? data.email.toLowerCase() : null,
    is_admin: data.is_admin === true,
  };
}

interface DbError {
  code?: string;
  message?: string;
}

/** True when pro_grants.user_id does not exist yet (migration not
 *  applied): Postgres 42703, or PostgREST schema-cache misses. */
function isMissingUserIdColumn(error: DbError | null): boolean {
  if (!error) return false;
  if (error.code === "42703" || error.code === "PGRST204") return true;
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("user_id") && msg.includes("column");
}

/**
 * Record a grant row. Returns recorded=false only for a guest
 * Account ID grant before the user_id migration is applied (the
 * premium flip still happens; there is simply no row to list yet).
 */
async function recordGrant(
  admin: AdminClient,
  email: string | null,
  userId: string | null,
  grantedBy: string | null
): Promise<{ recorded: boolean; error: DbError | null }> {
  if (email) {
    const { error } = await admin.from("pro_grants").upsert(
      { email, user_id: userId, granted_by: grantedBy },
      { onConflict: "email", ignoreDuplicates: true }
    );
    if (!error) return { recorded: true, error: null };
    if (isMissingUserIdColumn(error)) {
      const { error: fallbackError } = await admin
        .from("pro_grants")
        .upsert(
          { email, granted_by: grantedBy },
          { onConflict: "email", ignoreDuplicates: true }
        );
      return { recorded: !fallbackError, error: fallbackError };
    }
    if (error.code === "23505" && userId) {
      // A row for this account already exists under user_id (granted
      // as a guest, email added since): merge the email onto it.
      const { error: mergeError } = await admin
        .from("pro_grants")
        .update({ email, granted_by: grantedBy })
        .eq("user_id", userId);
      return { recorded: !mergeError, error: mergeError };
    }
    return { recorded: false, error };
  }
  if (userId) {
    const { error } = await admin.from("pro_grants").upsert(
      { email: null, user_id: userId, granted_by: grantedBy },
      { onConflict: "user_id", ignoreDuplicates: true }
    );
    if (!error) return { recorded: true, error: null };
    if (isMissingUserIdColumn(error)) {
      return { recorded: false, error: null };
    }
    return { recorded: false, error };
  }
  return { recorded: false, error: null };
}

/** Delete every grant row for this account/email. Tolerates the
 *  user_id column not existing yet. */
async function deleteGrants(
  admin: AdminClient,
  email: string | null,
  userId: string | null
): Promise<DbError | null> {
  if (userId) {
    const { error } = await admin
      .from("pro_grants")
      .delete()
      .eq("user_id", userId);
    if (error && !isMissingUserIdColumn(error)) return error;
  }
  if (email) {
    const { error } = await admin
      .from("pro_grants")
      .delete()
      .eq("email", email);
    if (error) return error;
  }
  return null;
}

/** GET — the owner roster + every current Pro grant. */
export async function GET(req: Request) {
  const auth = await requireAdmin(req, "users.view");
  if (!auth) return forbidden();

  const withUserId = await auth.admin
    .from("pro_grants")
    .select("email, user_id, granted_by, created_at")
    .order("created_at", { ascending: true });
  if (!withUserId.error) {
    return NextResponse.json({
      owners: [...OWNER_ADMIN_EMAILS],
      grants: withUserId.data ?? [],
    });
  }
  if (!isMissingUserIdColumn(withUserId.error)) {
    return NextResponse.json(
      { error: "Could not load Pro grants" },
      { status: 500 }
    );
  }
  const { data, error } = await auth.admin
    .from("pro_grants")
    .select("email, granted_by, created_at")
    .order("created_at", { ascending: true });
  if (error) {
    return NextResponse.json(
      { error: "Could not load Pro grants" },
      { status: 500 }
    );
  }
  return NextResponse.json({
    owners: [...OWNER_ADMIN_EMAILS],
    grants: (data ?? []).map((g) => ({ ...g, user_id: null })),
  });
}

/** POST { email } or { accountId } — grant Pro. An email grant
 *  applies to the existing profile immediately, or at signup via
 *  the trigger when no account exists yet. An Account ID grant
 *  needs the account to exist (404 when it does not) and flips
 *  premium on that exact profile right away. */
export async function POST(req: Request) {
  const auth = await requireAdmin(req, "users.manage");
  if (!auth) return forbidden();

  const { email: bodyEmail, accountId } = await readBody(req);
  if (!bodyEmail && !accountId) {
    return NextResponse.json(
      { error: "Enter a valid email address or a full Account ID" },
      { status: 400 }
    );
  }

  let profile: ProfileRow | null = null;
  let email: string | null = bodyEmail;
  if (accountId) {
    profile = await profileById(auth.admin, accountId);
    if (!profile) {
      return NextResponse.json(
        { error: "No account found for that Account ID" },
        { status: 404 }
      );
    }
    email = profile.email;
  } else if (bodyEmail) {
    profile = await profileByEmail(auth.admin, bodyEmail);
  }
  const userId = profile?.id ?? null;

  // Owners already have every plan free — a grant row is meaningless.
  if (email && isOwnerAdminEmail(email)) {
    return NextResponse.json({
      ok: true,
      email,
      accountId: userId,
      alreadyOwner: true,
      appliedNow: true,
      recorded: false,
    });
  }

  // Who is granting (recorded on the row for the panel).
  const { data: caller } = await auth.admin
    .from("profiles")
    .select("email")
    .eq("id", auth.userId)
    .single();
  const grantedBy =
    typeof caller?.email === "string" ? caller.email : null;

  const { recorded, error: grantError } = await recordGrant(
    auth.admin,
    email,
    userId,
    grantedBy
  );
  if (grantError) {
    return NextResponse.json(
      { error: "Could not save the grant" },
      { status: 500 }
    );
  }

  // Existing account? Flip premium on right now (service role — the
  // protect_profile_privileges trigger allows exactly this path).
  if (profile) {
    const { error: flipError } = await auth.admin
      .from("profiles")
      .update({ is_premium: true })
      .eq("id", profile.id);
    if (flipError) {
      return NextResponse.json(
        { error: "Grant saved, but the profile update failed" },
        { status: 500 }
      );
    }
    return NextResponse.json({
      ok: true,
      email,
      accountId: userId,
      appliedNow: true,
      recorded,
    });
  }

  return NextResponse.json({
    ok: true,
    email,
    accountId: null,
    appliedNow: false,
    recorded,
  });
}

/** DELETE { email } or { accountId } — revoke a grant. Owner
 *  admins can NEVER be revoked; any other admin's premium is left
 *  untouched (their access doesn't come from the grant list). */
export async function DELETE(req: Request) {
  const auth = await requireAdmin(req, "users.manage");
  if (!auth) return forbidden();

  const { email: bodyEmail, accountId } = await readBody(req);
  if (!bodyEmail && !accountId) {
    return NextResponse.json(
      { error: "Enter a valid email address or a full Account ID" },
      { status: 400 }
    );
  }

  let profile: ProfileRow | null = null;
  let email: string | null = bodyEmail;
  if (accountId) {
    profile = await profileById(auth.admin, accountId);
    if (!profile) {
      return NextResponse.json(
        { error: "No account found for that Account ID" },
        { status: 404 }
      );
    }
    email = profile.email;
  } else if (bodyEmail) {
    profile = await profileByEmail(auth.admin, bodyEmail);
  }
  const userId = profile?.id ?? null;

  if (email && isOwnerAdminEmail(email)) {
    return NextResponse.json(
      {
        error:
          "Owner admins can't be revoked — cerxemm@gmail.com and zayneasad7@gmail.com always keep full access and every plan free.",
      },
      { status: 400 }
    );
  }

  const grantError = await deleteGrants(auth.admin, email, userId);
  if (grantError) {
    return NextResponse.json(
      { error: "Could not remove the grant" },
      { status: 500 }
    );
  }

  let profileUpdated = false;
  if (profile && !profile.is_admin) {
    const { error: flipError } = await auth.admin
      .from("profiles")
      .update({ is_premium: false })
      .eq("id", profile.id);
    if (flipError) {
      return NextResponse.json(
        { error: "Grant removed, but the profile update failed" },
        { status: 500 }
      );
    }
    profileUpdated = true;
  }

  return NextResponse.json({
    ok: true,
    email,
    accountId: userId,
    profileUpdated,
  });
}
