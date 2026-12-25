"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Public-page reveal without framer-motion. Same fade-and-rise
 * feel as motion.Reveal, but the marketing bundle no longer pays
 * for the full animation library just to fade sections in.
 */
export function RevealLite({
  children,
  delay = 0,
  y = 26,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Above-the-fold content must never start invisible: that read
    // as link delay after navigation (0.6s fade measured).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight) {
      setInstant(true);
      setShown(true);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "none" : `translateY(${y}px)`,
        transition: instant ? "none" : `opacity .28s cubic-bezier(.22,1,.36,1) ${Math.min(delay, 0.08)}s, transform .28s cubic-bezier(.22,1,.36,1) ${Math.min(delay, 0.08)}s`,
        willChange: shown ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

/** CountUp without framer-motion, for calculators. */
export function CountUpLite({
  value, decimals = 0, duration = 0.6, className = "", prefix = "", suffix = "",
}: {
  value: number; decimals?: number; duration?: number; className?: string; prefix?: string; suffix?: string;
}) {
  const [display, setDisplay] = useState(value.toFixed(decimals));
  useEffect(() => {
    let raf = 0; const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / (duration * 1000));
      setDisplay((value * (1 - Math.pow(1 - t, 3))).toFixed(decimals));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, decimals, duration]);
  return <span className={className}>{prefix}{display}{suffix}</span>;
}
