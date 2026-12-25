"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Applies the admin-chosen website theme preset (2026-12-25).
 * Static HTML stays baked; CSS variables swap client-side from
 * /api/theme (CDN-cached 30s) and localStorage paints repeat
 * visits instantly. Admin and /kv2 keep their own design: theme
 * vars are removed there.
 */
const KEY = "mewmax-theme-vars";

function apply(vars: Record<string, string>) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.themeApplied = "1";
}

function clear() {
  const root = document.documentElement;
  if (!root.dataset.themeApplied) return;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    for (const k of Object.keys(saved)) root.style.removeProperty(k);
  } catch { /* nothing to clear */ }
  delete root.dataset.themeApplied;
}

let themeFetchedAt = 0;
export default function ThemeApplier() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/kv2")) {
      clear();
      return;
    }
    // Fetch once per session, revalidate at most every 5 minutes.
    // Previously every route change refetched /api/theme twice,
    // competing with the navigation RSC request.
    if (Date.now() - themeFetchedAt < 300_000) return;
    themeFetchedAt = Date.now();
    let live = true;
    fetch("/api/theme", { priority: "low" } as RequestInit)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { vars?: Record<string, string> } | null) => {
        if (!live || !json?.vars) return;
        apply(json.vars);
        try { localStorage.setItem(KEY, JSON.stringify(json.vars)); } catch { /* private mode */ }
      })
      .catch(() => { /* default theme stands */ });
    return () => { live = false; };
  }, [pathname]);
  return null;
}
