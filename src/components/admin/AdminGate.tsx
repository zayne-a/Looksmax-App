"use client";

import {
  createContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getSupabase } from "@/lib/supabase";
import NotFoundExperience from "@/components/NotFoundExperience";

/**
 * AdminGate + AdminChecking — the invisible-admin gate.
 *
 * Two kinds of actor reach /admin:
 *   owner — signs in with Supabase on ad.mewmax.xyz as before.
 *   mod   — signs in at their chosen main-domain path
 *           (e.g. mewmax.xyz/admin-v1); the server sets a session
 *           cookie and they land in this same dashboard, filtered
 *           to their permissions.
 *
 * Probe order (presentation only — every API re-checks server-side):
 *   1. GET /api/admin/session with NO auth header. A mod cookie
 *      answers here; the token handed to pages is the placeholder
 *      "mod-session" and the server authorises from the cookie.
 *   2. Supabase bearer token → GET /api/admin/session with it.
 *      The owner answers here and pages keep sending the real
 *      bearer token exactly as they always have.
 *   3. If the session endpoint is unreachable but a Supabase token
 *      exists, fall back to the legacy /api/admin/pro probe so the
 *      owner is never locked out by a session-endpoint hiccup.
 *
 *   checking → neutral brand loader, no copy confirming /admin.
 *   denied   → the app's real 404, signed-out and non-admin alike.
 *   ready    → children(token, actor). The actor is also provided
 *              via AdminActorContext so AdminShell can read it
 *              without AdminGateShell having to thread props.
 */

export interface AdminActor {
  kind: "owner" | "mod";
  id: string;
  name: string;
  email: string;
  permissions: string[];
  path?: string;
}

export const AdminActorContext = createContext<AdminActor | null>(null);

export function AdminChecking() {
  return (
    <div
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4"
      role="status"
      aria-label="Loading MewMax admin"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.svg"
        alt=""
        width={56}
        height={56}
        className="animate-pulse rounded-2xl"
      />
      <p className="animate-pulse font-display text-2xl font-extrabold tracking-tight">
        <span className="gold-text">MEWMAX</span>
      </p>
      <p className="text-sm font-semibold text-zinc-500">Loading admin…</p>
    </div>
  );
}

type GateState = "checking" | "denied" | "ready";

function asActor(value: unknown): AdminActor | null {
  if (!value || typeof value !== "object") return null;
  const a = value as Record<string, unknown>;
  if (a.kind !== "owner" && a.kind !== "mod") return null;
  return {
    kind: a.kind,
    id: typeof a.id === "string" ? a.id : "",
    name: typeof a.name === "string" ? a.name : "",
    email: typeof a.email === "string" ? a.email : "",
    permissions: Array.isArray(a.permissions)
      ? a.permissions.filter((p): p is string => typeof p === "string")
      : [],
    path: typeof a.path === "string" ? a.path : undefined,
  };
}

async function probeSession(
  bearer?: string
): Promise<AdminActor | null> {
  try {
    const res = await fetch("/api/admin/session", {
      credentials: "same-origin",
      headers: bearer ? { Authorization: `Bearer ${bearer}` } : undefined,
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as {
      actor?: unknown;
    } | null;
    return asActor(json?.actor);
  } catch {
    return null;
  }
}

export default function AdminGate({
  children,
}: {
  children: (token: string, actor: AdminActor) => ReactNode;
}) {
  const [state, setState] = useState<GateState>("checking");
  const [token, setToken] = useState<string | null>(null);
  const [actor, setActor] = useState<AdminActor | null>(null);

  useEffect(() => {
    let live = true;
    const ready = (tok: string, act: AdminActor) => {
      if (!live) return;
      setToken(tok);
      setActor(act);
      setState("ready");
    };
    const denied = () => {
      if (live) setState("denied");
    };

    void (async () => {
      // 1. Mod session cookie (no auth header).
      const cookieActor = await probeSession();
      if (!live) return;
      if (cookieActor?.kind === "mod") {
        ready("mod-session", cookieActor);
        return;
      }

      // 2. Owner Supabase bearer.
      const sb = getSupabase();
      const tok = sb
        ? ((await sb.auth.getSession()).data.session?.access_token ?? null)
        : null;
      if (!live) return;
      if (!tok) {
        // An owner cookie with no Supabase session still counts;
        // pages send the placeholder and the server uses the cookie.
        if (cookieActor?.kind === "owner") {
          ready("owner-session", cookieActor);
        } else {
          denied();
        }
        return;
      }

      const bearerActor = await probeSession(tok);
      if (!live) return;
      if (bearerActor) {
        ready(
          bearerActor.kind === "mod" ? "mod-session" : tok,
          bearerActor
        );
        return;
      }
      if (cookieActor?.kind === "owner") {
        ready(tok, cookieActor);
        return;
      }

      // 3. Legacy fallback probe (owner only).
      try {
        const res = await fetch("/api/admin/pro", {
          headers: { Authorization: `Bearer ${tok}` },
        });
        if (!live) return;
        if (!res.ok) {
          denied();
          return;
        }
        ready(tok, {
          kind: "owner",
          id: "",
          name: "Owner",
          email: "",
          permissions: ["*"],
        });
      } catch {
        denied();
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  if (state === "checking") return <AdminChecking />;
  if (state === "denied" || !token || !actor) return <NotFoundExperience />;
  return (
    <AdminActorContext.Provider value={actor}>
      {children(token, actor)}
    </AdminActorContext.Provider>
  );
}
