"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SUPPORT_AVATAR } from "@/lib/support-avatar";
import {
  clampSupportPanelSize,
  parseSupportPanelSize,
  SUPPORT_PANEL_DEFAULT,
  SUPPORT_PANEL_STORAGE_KEY,
  type SupportPanelSize,
} from "@/lib/support-panel";

/**
 * Max — the MewMax support guide (Zayne, 2026-10-21; homepage-only
 * rework 2026-10-22). Max lives on the MAIN HOMEPAGE only: he pops in
 * as a tidy Ask Max pill fixed bottom-right with safe-area spacing.
 * Answers come from /api/support, which
 * runs on its own dedicated AI key (60 req/day/IP).
 */

type Msg = { role: "user" | "model"; content: string };

const QUICK: { label: string; send: string }[] = [
  { label: "How does the scan work?", send: "How does the scan work?" },
  { label: "What do I get for free?", send: "What do I get for free?" },
  { label: "How much is Pro?", send: "How much is Pro?" },
  {
    label: "Earn as a creator",
    send: "How can I earn with the creator program?",
  },
];

const GREETING =
  "Hey, I am Max, MewMax support. Ask me about the scan, free vs Pro, pricing, or earning as a creator. Your personal Coach lives inside Pro.";


/* Render an assistant message in Max's formatted voice (2026-10-22):
   - bare http(s) URLs and markdown-style [label](url) become real
     anchors (new tab, underlined) — link behaviour unchanged, and
     only http/https ever linkifies;
   - **bold** segments become <strong>; a segment holding a digit
     (a stat: a score, a price, a count) also gets the accent
     highlight so numbers pop;
   - a line opening with a SHORT CAPS label ("THE FIX:", "YOUR
     NUMBER:"), optionally after a leading emoji, renders the label
     mint / semibold / uppercase;
   - line breaks and blank-line sections are preserved as blocks.
   Built purely from text + elements — no raw HTML, no dangerouslySet
   HTML. Raw "**" is NEVER shown: unmatched markers are stripped, and
   any parse failure falls back to plain text. */
const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;
const BOLD_RE = /\*\*([^*]+)\*\*/g;
const LABEL_RE = /^([A-Z][A-Z0-9 '&/+.-]{1,40}:)\s*(.*)$/;
const EMOJI_LABEL_RE =
  /^([^\p{L}\p{N}\s]{1,4}\s+)([A-Z][A-Z0-9 '&/+.-]{1,40}:)\s*(.*)$/u;

const stripMarks = (s: string) => s.replace(/\*\*/g, "");

function linkify(text: string, keyBase: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(text)) !== null) {
    if (m.index > last) parts.push(stripMarks(text.slice(last, m.index)));
    const anchorCls =
      "font-semibold text-[var(--color-gold-soft)] underline decoration-[var(--color-gold-soft)]/50 underline-offset-2 transition hover:text-[var(--color-bone)]";
    if (m[1] && m[2]) {
      parts.push(
        <a
          key={`${keyBase}-a${k++}`}
          href={m[2]}
          target="_blank"
          rel="noopener noreferrer"
          className={anchorCls}
        >
          {stripMarks(m[1])}
        </a>,
      );
    } else if (m[3]) {
      let url = m[3];
      let trail = "";
      while (/[.,;:!?]$/.test(url)) {
        trail = url.slice(-1) + trail;
        url = url.slice(0, -1);
      }
      if (url.endsWith(")") && !url.includes("(")) {
        trail = ")" + trail;
        url = url.slice(0, -1);
      }
      parts.push(
        <a
          key={`${keyBase}-a${k++}`}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={anchorCls}
        >
          {url}
        </a>,
      );
      if (trail) parts.push(trail);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(stripMarks(text.slice(last)));
  return parts;
}

/* One line's inline content: **bold** → <strong> (stat-like content —
   anything holding a digit — gets the accent highlight), everything
   else through the linkifier exactly as before. */
function renderInline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  BOLD_RE.lastIndex = 0;
  while ((m = BOLD_RE.exec(text)) !== null) {
    if (m.index > last)
      out.push(...linkify(text.slice(last, m.index), `${keyBase}-p${k++}`));
    const inner = m[1];
    const statLike = /\d/.test(inner);
    out.push(
      <strong
        key={`${keyBase}-b${k++}`}
        className={
          statLike
            ? "font-bold text-[var(--color-gold-soft)]"
            : "font-bold text-[var(--color-bone)]"
        }
      >
        {linkify(inner, `${keyBase}-bi${k}`)}
      </strong>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length)
    out.push(...linkify(text.slice(last), `${keyBase}-t${k++}`));
  return out;
}

const isLabel = (label: string) =>
  (label.match(/[A-Z]/g) ?? []).length >= 2;

const LABEL_CLS = "font-semibold uppercase tracking-wide text-[var(--color-gold-soft)]";

function renderRichText(rawText: string): ReactNode {
  const text = rawText.replace(/\s*[\u2014\u2013]\s*/g, ", ");
  try {
    return text.split("\n").map((line, i) => {
      if (line.trim() === "") {
        return <span key={i} className="block h-2" aria-hidden="true" />;
      }
      const direct = line.match(LABEL_RE);
      if (direct && isLabel(direct[1])) {
        return (
          <span key={i} className="block">
            <span className={LABEL_CLS}>{direct[1]}</span>
            {direct[2] ? <> {renderInline(direct[2], `l${i}`)}</> : null}
          </span>
        );
      }
      const emojiLed = line.match(EMOJI_LABEL_RE);
      if (emojiLed && isLabel(emojiLed[2])) {
        return (
          <span key={i} className="block">
            {emojiLed[1]}
            <span className={LABEL_CLS}>{emojiLed[2]}</span>
            {emojiLed[3] ? <> {renderInline(emojiLed[3], `l${i}`)}</> : null}
          </span>
        );
      }
      return (
        <span key={i} className="block">
          {renderInline(line, `l${i}`)}
        </span>
      );
    });
  } catch {
    // Parse edge case — plain text, markers stripped, never raw "**".
    return stripMarks(text);
  }
}

export default function SupportChat() {
  const pathname = usePathname();
  const [view, setView] = useState<"closed" | "open" | "closing">("closed");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [panelSize, setPanelSize] = useState<SupportPanelSize>(SUPPORT_PANEL_DEFAULT);
  const [isDesktop, setIsDesktop] = useState(false);
  const [dragging, setDragging] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const closeTimer = useRef<number | null>(null);
  const nearBottomRef = useRef(true);
  const savedScrollTopRef = useRef<number | null>(null);
  const sizeLoadedRef = useRef(false);
  const dragRef = useRef<{
    edge: "top" | "left" | "corner";
    startX: number;
    startY: number;
    startSize: SupportPanelSize;
  } | null>(null);

  const onHome = pathname === "/";

  const persistSize = useCallback((size: SupportPanelSize) => {
    try {
      window.localStorage.setItem(SUPPORT_PANEL_STORAGE_KEY, JSON.stringify(size));
    } catch {
      // Private browsing can refuse storage; resizing still works.
    }
  }, []);

  const applySize = useCallback(
    (size: SupportPanelSize, persist = false) => {
      const clamped = clampSupportPanelSize(size, {
        width: window.innerWidth,
        height: window.innerHeight,
      });
      setPanelSize(clamped);
      if (persist) persistSize(clamped);
      return clamped;
    },
    [persistSize],
  );

  useEffect(() => {
    const media = window.matchMedia("(min-width: 640px)");
    const sync = () => {
      setIsDesktop(media.matches);
      if (media.matches) {
        setPanelSize((current) =>
          clampSupportPanelSize(current, {
            width: window.innerWidth,
            height: window.innerHeight,
          }),
        );
      }
    };
    if (!sizeLoadedRef.current) {
      sizeLoadedRef.current = true;
      const saved = parseSupportPanelSize(
        window.localStorage.getItem(SUPPORT_PANEL_STORAGE_KEY),
      );
      if (saved) {
        setPanelSize(
          clampSupportPanelSize(saved, {
            width: window.innerWidth,
            height: window.innerHeight,
          }),
        );
      }
    }
    sync();
    media.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    if (view !== "open") return;
    const el = scrollRef.current;
    if (!el) return;
    if (savedScrollTopRef.current !== null && !nearBottomRef.current) {
      el.scrollTop = savedScrollTopRef.current;
    } else if (nearBottomRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [msgs, view, busy]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input, view]);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  const openPanel = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setView("open");
  };

  const resetSize = () => {
    applySize(SUPPORT_PANEL_DEFAULT, true);
  };

  const startResize = (
    edge: "top" | "left" | "corner",
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (!isDesktop) return;
    event.preventDefault();
    dragRef.current = {
      edge,
      startX: event.clientX,
      startY: event.clientY,
      startSize: panelSize,
    };
    setDragging(true);
    const move = (moveEvent: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      applySize({
        width:
          drag.edge === "top"
            ? drag.startSize.width
            : drag.startSize.width + (drag.startX - moveEvent.clientX),
        height:
          drag.edge === "left"
            ? drag.startSize.height
            : drag.startSize.height + (drag.startY - moveEvent.clientY),
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      dragRef.current = null;
      setDragging(false);
      setPanelSize((current) => {
        const clamped = clampSupportPanelSize(current, {
          width: window.innerWidth,
          height: window.innerHeight,
        });
        persistSize(clamped);
        return clamped;
      });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  const resizeWithKeyboard = (
    edge: "top" | "left" | "corner",
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) => {
    const step = event.shiftKey ? 40 : 10;
    let width = panelSize.width;
    let height = panelSize.height;
    if (edge !== "top" && event.key === "ArrowLeft") width += step;
    else if (edge !== "top" && event.key === "ArrowRight") width -= step;
    else if (edge !== "left" && event.key === "ArrowUp") height += step;
    else if (edge !== "left" && event.key === "ArrowDown") height -= step;
    else return;
    event.preventDefault();
    applySize({ width, height }, true);
  };

  // Homepage only — Max is completely absent everywhere else.
  if (!onHome) return null;

  const minimise = () => {
    savedScrollTopRef.current = scrollRef.current?.scrollTop ?? savedScrollTopRef.current;
    setView("closing");
    closeTimer.current = window.setTimeout(() => setView("closed"), 190);
  };

  const close = () => {
    minimise();
    closeTimer.current = window.setTimeout(() => {
      setView("closed");
      setMsgs([]);
      setInput("");
    }, 190);
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const history = msgs.slice(-10);
    nearBottomRef.current = true;
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q, history }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      setMsgs((m) => [
        ...m,
        {
          role: "model",
          content:
            data.reply ??
            data.error ??
            "Something glitched. Try asking that again.",
        },
      ]);
    } catch {
      setMsgs((m) => [
        ...m,
        {
          role: "model",
          content: "I could not connect just now. Try again in a moment.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const lastUser = [...msgs].reverse().find((m) => m.role === "user");
  const showPriceCard =
    msgs.length > 0 &&
    msgs[msgs.length - 1].role === "model" &&
    (/price|pricing|cost|how much|pro\b/i.test(lastUser?.content ?? "") ||
      msgs[msgs.length - 1].content.includes("$4.99"));

  const avatar = (size: string, ring: boolean) => (
    <span className={`relative block shrink-0 ${size}`}>
      <span
        className={`block h-full w-full overflow-hidden rounded-full ${
          ring ? "ring-2 ring-[var(--color-gold-soft)]" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SUPPORT_AVATAR} alt="" draggable={false} className="h-full w-full object-cover" />
      </span>
      {ring && (
        <span className="absolute bottom-0 right-0 z-10 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-ink-3)] bg-[var(--color-gold)]" />
      )}
    </span>
  );

  return (
    <>
      {view === "closed" && (
        <button
          onClick={openPanel}
          aria-label="Ask Max, the MewMax support guide"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex items-center gap-2.5 rounded-full border border-[var(--color-ink-4)] bg-[var(--color-ink-3)] py-2 pl-2 pr-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition hover:bg-[var(--color-ink-4)]"
        >
          {avatar("h-9 w-9", true)}
          <span className="text-sm font-semibold text-[var(--color-bone)]">Ask Max</span>
        </button>
      )}

      {view !== "closed" && (
        <div
          role="dialog"
          aria-label="Max, MewMax support"
          onKeyDown={(event) => {
            if (event.key === "Escape") minimise();
          }}
          style={
            isDesktop
              ? { width: panelSize.width, height: panelSize.height }
              : undefined
          }
          className={`fixed inset-x-0 bottom-0 z-50 flex h-[min(620px,88dvh)] w-full flex-col overflow-hidden rounded-t-[var(--theme-radius)] border border-[var(--color-ink-4)] bg-[var(--color-ink-2)] text-[var(--color-bone)] shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:rounded-[var(--theme-radius)] ${view === "closing" ? "max-panel-out" : "max-panel-in"}`}
        >
          {dragging && (
            <span className="pointer-events-none absolute left-3 top-3 z-20 rounded-full bg-[var(--color-ink)] px-2 py-1 text-[11px] font-semibold text-[var(--color-gold-soft)]">
              {panelSize.width} × {panelSize.height}
            </span>
          )}
          <div
            role="separator"
            aria-label="Resize Max height. Arrow keys resize, Shift for larger steps."
            aria-orientation="horizontal"
            tabIndex={0}
            onPointerDown={(event) => startResize("top", event)}
            onKeyDown={(event) => resizeWithKeyboard("top", event)}
            className="absolute inset-x-6 top-0 z-20 hidden h-2 cursor-ns-resize touch-none outline-none focus-visible:bg-[var(--color-gold-soft)]/30 sm:block"
          />
          <div
            role="separator"
            aria-label="Resize Max width. Arrow keys resize, Shift for larger steps."
            aria-orientation="vertical"
            tabIndex={0}
            onPointerDown={(event) => startResize("left", event)}
            onKeyDown={(event) => resizeWithKeyboard("left", event)}
            className="absolute inset-y-6 left-0 z-20 hidden w-2 cursor-ew-resize touch-none outline-none focus-visible:bg-[var(--color-gold-soft)]/30 sm:block"
          />
          <div
            role="separator"
            aria-label="Resize Max. Arrow keys resize, Shift for larger steps. Double click resets size."
            tabIndex={0}
            onPointerDown={(event) => startResize("corner", event)}
            onKeyDown={(event) => resizeWithKeyboard("corner", event)}
            onDoubleClick={resetSize}
            className="group absolute left-0 top-0 z-30 hidden h-5 w-5 cursor-nwse-resize touch-none outline-none sm:block"
          >
            <span className="absolute left-1.5 top-1.5 h-2.5 w-2.5 border-l-2 border-t-2 border-[var(--color-gold-soft)] opacity-0 transition group-hover:opacity-80 group-focus-visible:opacity-100" />
          </div>
          <div className="flex items-center gap-3 border-b border-[var(--color-ink-4)] bg-[var(--color-ink-3)] px-4 py-3">
            {avatar("h-11 w-11", true)}
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[15px] font-bold text-[var(--color-bone)]" style={{ fontFamily: "var(--font-display)" }}>Max</p>
              <p className="text-xs text-[var(--color-muted)]">
                Support · scan, pricing, creator
              </p>
            </div>
            <button
              onClick={minimise}
              aria-label="Minimise support chat"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-ink-4)] text-[var(--color-muted)] transition hover:text-[var(--color-bone)]"
            >
              −
            </button>
            <button
              onClick={close}
              aria-label="Close support chat"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-ink-4)] text-[var(--color-muted)] transition hover:text-[var(--color-bone)]"
            >
              ✕
            </button>
          </div>

          <div
            ref={scrollRef}
            onScroll={(event) => {
              const el = event.currentTarget;
              savedScrollTopRef.current = el.scrollTop;
              nearBottomRef.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 96;
            }}
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            <div className="flex items-end gap-2">
              {avatar("h-7 w-7", false)}
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-[var(--color-ink-3)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-bone)]">
                {GREETING}
              </div>
            </div>
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div
                  key={i}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[var(--color-gold-soft)] px-3.5 py-2.5 text-sm font-semibold leading-relaxed text-[var(--color-ink)]"
                >
                  {m.content}
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2">
                  {avatar("h-7 w-7", false)}
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-[var(--color-ink-3)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-bone)]">
                    {renderRichText(m.content)}
                  </div>
                </div>
              ),
            )}
            {showPriceCard && !busy && (
              <div className="ml-9 overflow-hidden rounded-2xl border border-[var(--color-ink-4)] bg-[var(--color-ink)] text-sm">
                <div className="flex items-center justify-between border-b border-[var(--color-ink-4)] px-3.5 py-2.5">
                  <span className="font-semibold text-[var(--color-bone)]">Face only app</span>
                  <span className="font-bold text-[var(--color-bone)]">$9.99<span className="font-medium text-[var(--color-muted)]">/mo</span></span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--color-ink-4)] px-3.5 py-2.5">
                  <span className="font-semibold text-[var(--color-bone)]">Food only app</span>
                  <span className="font-bold text-[var(--color-bone)]">$9.99<span className="font-medium text-[var(--color-muted)]">/mo</span></span>
                </div>
                <div className="flex items-center justify-between bg-[var(--color-ink-3)] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 font-bold text-[var(--color-bone)]">
                    MewMax, both + Coach
                    <span className="rounded-full bg-[var(--color-gold-soft)] px-1.5 py-px text-[9px] font-black tracking-wide text-[var(--color-ink)]">PRO</span>
                  </span>
                  <span className="font-bold text-[var(--color-gold-soft)]">$4.99<span className="font-medium text-[var(--color-muted)]">/mo</span></span>
                </div>
                <p className="px-3.5 py-2.5 text-xs leading-relaxed text-[var(--color-muted)]">
                  US prices. Local pricing shows in the app. Free keeps your true PSL and Potential.
                </p>
              </div>
            )}
            {busy && (
              <div className="flex items-end gap-2" aria-label="Max is typing">
                {avatar("h-7 w-7", false)}
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-[var(--color-ink-3)] px-3.5 py-3">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-gold-soft)]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-gold-soft)] [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--color-gold-soft)] [animation-delay:300ms]" />
                </div>
              </div>
            )}
            {!busy && (
              <div className="flex flex-wrap gap-2 pl-9 pt-1">
                {QUICK.filter(
                  (q) => !msgs.some((m) => m.role === "user" && m.content === q.send),
                ).map((q) => (
                  <button
                    key={q.label}
                    onClick={() => void send(q.send)}
                    className="rounded-full border border-[var(--color-gold-soft)]/45 px-3 py-1.5 text-xs font-semibold text-[var(--color-gold-soft)] transition hover:bg-[var(--color-gold-soft)]/10"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--color-ink-4)] bg-[var(--color-ink-2)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder="Ask Max..."
                maxLength={800}
                rows={1}
                aria-label="Ask Max"
                className="max-h-[120px] min-h-11 flex-1 resize-none overflow-y-auto rounded-2xl border border-[var(--color-ink-4)] bg-[var(--color-ink-3)] px-4 py-3 text-sm leading-5 text-[var(--color-bone)] outline-none placeholder:text-[var(--color-muted)] focus:border-[var(--color-gold-soft)]/60"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="h-11 shrink-0 rounded-full bg-[var(--color-gold-soft)] px-5 text-sm font-bold text-[var(--color-ink)] transition disabled:opacity-40"
              >
                Send
              </button>
            </form>
            <p className="pt-2 text-center text-[11px] text-[var(--color-muted)]">
              Max is support. Coach, your personal plan, is inside Pro.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
