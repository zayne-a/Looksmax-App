"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
// Lite gate settings: only maintenance + announcement are needed
// here. Importing the full settings module pulled deck/persuasion/
// interface normalisers into every public page bundle.
interface GateSettings {
  maintenance: { on: boolean; message: string };
  announcement: { on: boolean; text: string };
}
const GATE_DEFAULTS: GateSettings = {
  maintenance: {
    on: false,
    message:
      "Mewmax is briefly down for scheduled maintenance. We will be back shortly — your scans and plans are safe.",
  },
  announcement: { on: false, text: "" },
};
let gateCache: GateSettings | null = null;
function useGateSettings(): GateSettings {
  const [settings, setSettings] = useState<GateSettings>(
    gateCache ?? GATE_DEFAULTS
  );
  useEffect(() => {
    if (gateCache) return;
    let live = true;
    const load = () => {
    // Low priority + idle: never compete with page assets/navigation.
    fetch("/api/settings", { priority: "low" } as RequestInit)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json || typeof json !== "object") return;
        const j = json as Record<string, any>;
        gateCache = {
          maintenance: {
            on: j.maintenance?.on === true,
            message:
              typeof j.maintenance?.message === "string"
                ? j.maintenance.message.slice(0, 300)
                : GATE_DEFAULTS.maintenance.message,
          },
          announcement: {
            on: j.announcement?.on === true,
            text:
              typeof j.announcement?.text === "string"
                ? j.announcement.text.slice(0, 300)
                : "",
          },
        };
        if (live) setSettings(gateCache);
      })
      .catch(() => {});
    };
    const idle = window.requestIdleCallback?.bind(window);
    let idleId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (idle) idleId = idle(load, { timeout: 3000 });
    else timer = setTimeout(load, 1500);
    return () => {
      live = false;
      if (idleId !== null) window.cancelIdleCallback?.(idleId);
      if (timer) clearTimeout(timer);
    };
  }, []);
  return settings;
}

/**
 * AppSettingsGate — the web consumer of the maintenance +
 * announcement settings (2026-10-22, /admin/settings).
 *
 * Maintenance ON: every app surface is replaced by the owner's
 * maintenance message — EXCEPT the auth pages and /admin itself
 * (the owner must always be able to sign in and reach the switch),
 * and except signed-in admins, who keep the full site so they can
 * work while it's down. The check is cosmetic by nature (the data
 * APIs keep their own auth); it is a real, enforced presentation
 * gate on every web surface, which is what maintenance mode is.
 *
 * Announcement ON: a banner with the owner's text renders at the
 * very top of the home page (and nowhere else, as specified).
 */

/** Routes that stay reachable during maintenance. */
const EXEMPT_PREFIXES = [
  "/kv2",
  "/reset-password",
  "/auth",
  "/admin",
];

function isExempt(pathname: string | null): boolean {
  if (!pathname) return false;
  return EXEMPT_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
}

export default function AppSettingsGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const settings = useGateSettings();
  const [isAdmin, setIsAdmin] = useState(false);

  // Only pay for the admin lookup while maintenance is actually on.
  useEffect(() => {
    if (!settings.maintenance.on) return;
    let live = true;
    void (async () => {
      const { getSupabase } = await import("@/lib/supabase");
      const sb = getSupabase();
      if (!sb) return;
      const { data } = await sb.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) return;
      const { data: profile } = await sb
        .from("profiles")
        .select("is_admin")
        .eq("id", uid)
        .single();
      if (live && profile?.is_admin === true) setIsAdmin(true);
    })();
    return () => {
      live = false;
    };
  }, [settings.maintenance.on]);

  const blocked =
    settings.maintenance.on && !isAdmin && !isExempt(pathname);

  if (blocked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-4">
        <div className="w-full max-w-md text-center">
          <p className="font-display text-3xl font-extrabold tracking-tight">
            <span className="gold-text">MEWMAX</span>
          </p>
          <h1 className="mt-6 font-display text-2xl font-extrabold text-bone">
            Down for maintenance
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {settings.maintenance.message}
          </p>
          <p className="mt-6 text-xs text-muted">
            Admin access is restricted.
          </p>
        </div>
      </main>
    );
  }

  const showBanner =
    pathname === "/" &&
    settings.announcement.on &&
    settings.announcement.text.trim().length > 0;

  return (
    <>
      {showBanner && (
        <div className="border-b border-gold/25 bg-gold/10 px-4 py-2.5 text-center">
          <p className="text-sm font-semibold text-gold-soft">
            {settings.announcement.text}
          </p>
        </div>
      )}
      {children}
    </>
  );
}
