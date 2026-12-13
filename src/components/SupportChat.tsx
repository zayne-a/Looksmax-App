"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SUPPORT_AVATAR } from "@/lib/support-avatar";

/**
 * Max — the MewMax support guide (Zayne, 2026-10-21; homepage-only
 * rework 2026-10-22). Max lives on the MAIN HOMEPAGE only: he pops in
 * as a tidy Ask Max pill fixed bottom-right with safe-area spacing.
 * Answers come from /api/support, which
 * runs on its own dedicated AI key (60 req/day/IP).
 */

type Msg = { role: "user" | "model"; content: string };

const QUICK = [
  "How does the scan work?",
  "What do I get for free?",
  "How much is Pro?",
  "Why do photo warnings appear?",
  "Is the meal tracker live?",
  "What is in the Vault?",
  "How can I earn with the creator program?",
];

const GREETING =
  "Hey, I'm Max, MewMax support. Ask me about the AI PSL scan, free vs Pro, pricing, your daily plan, the Vault, or the creator program.";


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
      "font-semibold text-gold-deep underline decoration-gold-deep/50 underline-offset-2 transition hover:text-bone";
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
            ? "rounded bg-gold/25 px-1 py-px font-bold text-bone"
            : "font-bold text-bone"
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

const LABEL_CLS = "font-semibold uppercase tracking-wide text-gold-soft";

function renderRichText(text: string): ReactNode {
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | null>(null);

  const onHome = pathname === "/";

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [msgs, view, busy]);

  useEffect(
    () => () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  // Homepage only — Max is completely absent everywhere else.
  if (!onHome) return null;

  const close = () => {
    setView("closing");
    closeTimer.current = window.setTimeout(() => setView("closed"), 190);
  };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const history = msgs.slice(-10);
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
            "Something glitched — try asking that again.",
        },
      ]);
    } catch {
      setMsgs((m) => [
        ...m,
        {
          role: "model",
          content: "I couldn't connect just now — try again in a moment.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {view === "closed" && (
        <button
          onClick={() => setView("open")}
          aria-label="Ask Max, the MewMax support guide"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex items-center gap-2.5 rounded-full border border-bone/15 bg-ink-2 py-2 pl-2 pr-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition hover:bg-ink-3"
        >
          <span className="relative block h-8 w-8 shrink-0">
            <span className="block h-full w-full overflow-hidden rounded-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SUPPORT_AVATAR} alt="" draggable={false} className="h-full w-full object-cover" />
            </span>
            <span className="absolute bottom-0 right-0 z-10 h-2.5 w-2.5 rounded-full border-2 border-ink-2 bg-gold" />
          </span>
          <span className="text-sm font-semibold text-bone">Ask Max</span>
        </button>
      )}

      {view !== "closed" && (
        <div
          className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-50 flex h-[min(560px,calc(100dvh-2.5rem))] w-[min(340px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-bone/10 bg-ink-2 text-bone shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:right-5 ${view === "closing" ? "max-panel-out" : "max-panel-in"}`}
        >
          <div className="flex items-center gap-3 border-b border-bone/10 px-4 py-3">
            <span className="relative block h-10 w-10 shrink-0">
              <span className="block h-full w-full overflow-hidden rounded-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={SUPPORT_AVATAR}
                  alt="Max"
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="absolute bottom-0 right-0 z-10 h-2.5 w-2.5 rounded-full border-2 border-ink-2 bg-gold" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-bold text-bone">Max</p>
              <p className="text-[11px] text-bone/60">
                MewMax support — scan, pricing, plan, Vault, fixes
              </p>
            </div>
            <button
              onClick={close}
              aria-label="Close support chat"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-bone/15 text-bone/60 transition hover:text-bone"
            >
              ✕
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-ink-3 px-3.5 py-2.5 text-sm leading-relaxed text-bone">
              {GREETING}
            </div>
            {msgs.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-gold/20 px-3.5 py-2.5 text-sm leading-relaxed text-bone"
                    : "max-w-[85%] rounded-2xl rounded-bl-md bg-ink-3 px-3.5 py-2.5 text-sm leading-relaxed text-bone"
                }
              >
                {m.role === "model" ? renderRichText(m.content) : m.content}
              </div>
            ))}
            {busy && (
              <div className="max-w-[60%] rounded-2xl rounded-bl-md bg-ink-3 px-3.5 py-2.5 text-sm text-bone/60">
                Max is typing…
              </div>
            )}
            {msgs.length === 0 && !busy && (
              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    onClick={() => void send(q)}
                    className="rounded-full border border-gold/40 px-3 py-1.5 text-xs font-semibold text-bone transition hover:bg-gold/15"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            className="flex items-center gap-2 border-t border-bone/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(input);
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Max about the app…"
              maxLength={800}
              className="h-11 flex-1 rounded-full border border-bone/15 bg-ink-3 px-4 text-sm text-bone outline-none placeholder:text-bone/45 focus:border-gold"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-sm font-black text-ink transition disabled:opacity-40"
            >
              →
            </button>
          </form>
        </div>
      )}
    </>
  );
}
