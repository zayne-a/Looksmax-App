"use client";

import { useEffect, useState } from "react";

/**
 * Header theme button (Zayne, 2026-12-25): app theme dark green is
 * primary; tapping switches the whole page to light and back.
 * Admin controls the primary theme and whether this toggle exists
 * (Themes tab). Visitor choice persists and overrides primary.
 */
export default function ThemeToggle() {
  const [light, setLight] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    function sync() {
      setLight(document.body.classList.contains("light"));
      try {
        const cfg = JSON.parse(localStorage.getItem("mewmax-theme-config") || "{}");
        setEnabled(cfg.toggleEnabled !== false);
      } catch {
        setEnabled(true);
      }
    }
    sync();
    window.addEventListener("mewmax-theme-config", sync);
    return () => window.removeEventListener("mewmax-theme-config", sync);
  }, []);

  if (!enabled) return null;

  function toggle() {
    const next = !document.body.classList.contains("light");
    document.body.classList.toggle("light", next);
    setLight(next);
    try {
      localStorage.setItem("mewmax-site-theme", next ? "light" : "dark");
    } catch {
      /* private mode */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      title="Theme"
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-ink-2 text-lg text-bone transition hover:border-gold hover:text-gold"
    >
      {light ? "☾" : "☀"}
    </button>
  );
}
