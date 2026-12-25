import { createClient } from "@supabase/supabase-js";

/** Bearer-token identity for small authenticated routes.
 *  Bounded 5s like score-ai: a slow auth service must not hang
 *  the function. Profile/entitlement stays with score-ai. */
export type BearerIdentity =
  | { ok: true; userId: string }
  | { ok: false; code: "auth_invalid" | "auth_unavailable" };

export async function userIdForBearer(token: string): Promise<BearerIdentity> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return { ok: false, code: "auth_unavailable" };
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
  try {
    const { data, error } = await Promise.race([
      admin.auth.getUser(token),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("stage_timeout")), 5_000)
      ),
    ]);
    if (error || !data?.user?.id) return { ok: false, code: "auth_invalid" };
    return { ok: true, userId: data.user.id };
  } catch (err) {
    const timedOut = err instanceof Error && err.message === "stage_timeout";
    return { ok: false, code: timedOut ? "auth_unavailable" : "auth_invalid" };
  }
}
