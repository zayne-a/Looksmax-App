"use client";

/**
 * Owner/admin access (2026-12-25). Public sign in/up removed;
 * this unlisted route is the only web password login. Obscurity
 * is not security: sign-in is followed by a profiles.is_admin
 * check, non-admin sessions are ended immediately, and every
 * admin API re-checks is_admin server-side.
 */
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Eyebrow } from "@/components/ui";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";

async function isAdminSession(): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb.auth.getSession();
  const uid = data.session?.user?.id;
  if (!uid) return false;
  const { data: profile } = await sb
    .from("profiles")
    .select("is_admin")
    .eq("id", uid)
    .single();
  return profile?.is_admin === true;
}

export default function Kv2Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void isAdminSession().then((ok) => {
      if (live && ok) window.location.assign("/admin");
    });
    return () => { live = false; };
  }, [router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { error: err } = await sb.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      setBusy(false);
      setError("Access denied.");
      return;
    }
    const ok = await isAdminSession();
    setBusy(false);
    if (!ok) {
      await sb.auth.signOut();
      setError("Access denied.");
      return;
    }
    window.location.assign("/admin");
  };

  const onForgot = async () => {
    const sb = getSupabase();
    if (!sb) return;
    if (!email.trim()) {
      setError("Enter your email above first.");
      return;
    }
    setError(null);
    const { error: err } = await sb.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${window.location.origin}/reset-password` }
    );
    if (err) setError("Could not send reset email.");
    else setNotice("Password reset email sent — check your inbox.");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6 sm:py-20">
      <div className="text-center">
        <Eyebrow>Restricted</Eyebrow>
        <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight">
          Admin <span className="gold-text">access</span>
        </h1>
      </div>
      <div className="mt-8">
        <Card>
          {!supabaseConfigured() ? (
            <p className="text-sm text-muted">Access unavailable.</p>
          ) : (
            <form onSubmit={onSubmit} className="space-y-3">
              {notice && (
                <p className="rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm font-semibold text-gold-soft">{notice}</p>
              )}
              {error && (
                <p className="rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-200">{error}</p>
              )}
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" autoComplete="email" className="input-premium w-full" />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" aria-label="Password" autoComplete="current-password" className="input-premium w-full" />
              <Button type="submit" className="w-full py-3.5" disabled={busy}>
                {busy ? "Checking…" : "Enter admin"}
              </Button>
              <button type="button" onClick={onForgot} className="w-full text-center text-sm font-semibold text-muted transition hover:text-gold-soft">
                Forgot your password?
              </button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
