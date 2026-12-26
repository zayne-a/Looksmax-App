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
      "font-semibold text-[#b9f4cd] underline decoration-[#b9f4cd]/50 underline-offset-2 transition hover:text-white";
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
            ? "font-bold text-[#b9f4cd]"
            : "font-bold text-white"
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

const LABEL_CLS = "font-semibold uppercase tracking-wide text-[#b9f4cd]";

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

  const minimise = () => {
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
          ring ? "ring-2 ring-[#b9f4cd]" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={SUPPORT_AVATAR} alt="" draggable={false} className="h-full w-full object-cover" />
      </span>
      {ring && (
        <span className="absolute bottom-0 right-0 z-10 h-2.5 w-2.5 rounded-full border-2 border-[#151d17] bg-[#57d98d]" />
      )}
    </span>
  );

  return (
    <>
      {view === "closed" && (
        <button
          onClick={() => setView("open")}
          aria-label="Ask Max, the MewMax support guide"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex items-center gap-2.5 rounded-full border border-white/10 bg-[#151d17] py-2 pl-2 pr-4 shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition hover:bg-[#1b261e]"
        >
          {avatar("h-9 w-9", true)}
          <span className="text-sm font-semibold text-white">Ask Max</span>
        </button>
      )}

      {view !== "closed" && (
        <div
          role="dialog"
          aria-label="Max, MewMax support"
          className={`fixed inset-x-0 bottom-0 z-50 flex h-[min(620px,88dvh)] w-full flex-col overflow-hidden rounded-t-[28px] border border-white/10 bg-[#101711] text-white shadow-[0_24px_60px_rgba(0,0,0,0.6)] sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[min(600px,calc(100dvh-2.5rem))] sm:w-[380px] sm:rounded-[28px] ${view === "closing" ? "max-panel-out" : "max-panel-in"}`}
        >
          <div className="flex items-center gap-3 border-b border-white/[0.07] bg-[#151d17] px-4 py-3">
            {avatar("h-11 w-11", true)}
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[15px] font-bold text-white">Max</p>
              <p className="text-xs text-white/55">
                Support · scan, pricing, creator
              </p>
            </div>
            <button
              onClick={minimise}
              aria-label="Minimise support chat"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:text-white"
            >
              −
            </button>
            <button
              onClick={close}
              aria-label="Close support chat"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:text-white"
            >
              ✕
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            <div className="flex items-end gap-2">
              {avatar("h-7 w-7", false)}
              <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-[#1b261e] px-3.5 py-2.5 text-sm leading-relaxed text-white">
                {GREETING}
              </div>
            </div>
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div
                  key={i}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-[#b9f4cd] px-3.5 py-2.5 text-sm font-semibold leading-relaxed text-[#0d2416]"
                >
                  {m.content}
                </div>
              ) : (
                <div key={i} className="flex items-end gap-2">
                  {avatar("h-7 w-7", false)}
                  <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-[#1b261e] px-3.5 py-2.5 text-sm leading-relaxed text-white">
                    {renderRichText(m.content)}
                  </div>
                </div>
              ),
            )}
            {showPriceCard && !busy && (
              <div className="ml-9 overflow-hidden rounded-2xl border border-white/10 bg-[#0c110e] text-sm">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
                  <span className="font-semibold text-white/85">Face only app</span>
                  <span className="font-bold text-white">$9.99<span className="font-medium text-white/50">/mo</span></span>
                </div>
                <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
                  <span className="font-semibold text-white/85">Food only app</span>
                  <span className="font-bold text-white">$9.99<span className="font-medium text-white/50">/mo</span></span>
                </div>
                <div className="flex items-center justify-between bg-[#16211a] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 font-bold text-white">
                    MewMax, both + Coach
                    <span className="rounded-full bg-[#ffd84d] px-1.5 py-px text-[9px] font-black tracking-wide text-[#0d2416]">PRO</span>
                  </span>
                  <span className="font-bold text-[#b9f4cd]">$4.99<span className="font-medium text-white/50">/mo</span></span>
                </div>
                <p className="px-3.5 py-2.5 text-xs leading-relaxed text-white/50">
                  US prices. Local pricing shows in the app. Free keeps your true PSL and Potential.
                </p>
              </div>
            )}
            {busy && (
              <div className="flex items-end gap-2" aria-label="Max is typing">
                {avatar("h-7 w-7", false)}
                <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-[#1b261e] px-3.5 py-3">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b9f4cd]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b9f4cd] [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#b9f4cd] [animation-delay:300ms]" />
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
                    className="rounded-full border border-[#b9f4cd]/45 px-3 py-1.5 text-xs font-semibold text-[#b9f4cd] transition hover:bg-[#b9f4cd]/10"
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-white/[0.07] bg-[#101711] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Max..."
                maxLength={800}
                aria-label="Ask Max"
                className="h-11 flex-1 rounded-2xl border border-white/10 bg-[#151d17] px-4 text-sm text-white outline-none placeholder:text-white/40 focus:border-[#b9f4cd]/60"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="h-11 shrink-0 rounded-full bg-[#b9f4cd] px-5 text-sm font-bold text-[#0d2416] transition disabled:opacity-40"
              >
                Send
              </button>
            </form>
            <p className="pt-2 text-center text-[11px] text-white/45">
              Max is support. Coach, your personal plan, is inside Pro.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
