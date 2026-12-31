"use client";

/**
 * /admin/blog — Blog composer (desktop site composer, not a phone
 * flow). Post list + editor on one page: markdown body with a
 * toolbar, hero upload, FAQ pairs, SEO checks, autosave, schedule
 * in IST, publish / trash / restore, and a preview modal.
 * Permissions: blogs.view / blogs.edit / blogs.publish /
 * blogs.delete disable the matching controls. Presentation only —
 * /api/admin/blog re-checks server-side.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAdmin } from "@/components/admin/AdminShell";
import { AdminCard, AdminSkeleton, Segmented } from "@/components/admin/ui";

type PostStatus = "draft" | "scheduled" | "live" | "trash";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  updated?: string;
  publishAt?: string | null;
  status: PostStatus;
  readMins: number;
  hero: string;
  heroAlt: string;
  keywords: string[];
  bodyMd: string;
  faq: [string, string][];
  source?: string;
  createdBy?: string;
  updatedBy?: string;
  [key: string]: unknown;
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-bone outline-none transition placeholder:text-zinc-600 focus:border-[#5EEAD4]/70 disabled:cursor-not-allowed disabled:opacity-60";
const labelCls =
  "mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.16em] text-zinc-500";
const btnMint =
  "rounded-full bg-[#5EEAD4] px-5 py-2.5 text-sm font-extrabold text-[#04201b] transition hover:bg-[#99f6e4] disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "rounded-full border border-white/15 px-4 py-2 text-[13px] font-bold text-bone transition hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4] disabled:cursor-not-allowed disabled:opacity-50";
const btnDanger =
  "rounded-full border border-rose-400/40 px-4 py-2 text-[13px] font-bold text-rose-300 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-50";
const toolBtn =
  "rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[13px] font-bold text-zinc-300 transition hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4] disabled:cursor-not-allowed disabled:opacity-50";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function wordCount(md: string): number {
  const words = md.replace(/[#>*`\-\[\]()!]/g, " ").trim().split(/\s+/);
  return words.length === 1 && words[0] === "" ? 0 : words.length;
}

function readMinsFor(md: string): number {
  return Math.max(1, Math.round(wordCount(md) / 200));
}

function todayIst(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function fmtDate(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(value.length > 10
      ? { hour: "numeric" as const, minute: "2-digit" as const }
      : {}),
  }).format(d);
}

/** ISO instant -> value for <input type="datetime-local"> in IST. */
function toIstInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  return new Date(t + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

/** datetime-local value read as IST wall time -> ISO instant. */
function fromIstInput(value: string): string | null {
  if (!value) return null;
  const t = Date.parse(`${value}:00+05:30`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

function normalizePost(raw: Record<string, unknown>): BlogPost {
  const keywords = Array.isArray(raw.keywords)
    ? raw.keywords.filter((k): k is string => typeof k === "string")
    : typeof raw.keywords === "string"
      ? raw.keywords.split(",").map((k) => k.trim()).filter(Boolean)
      : [];
  const faq: [string, string][] = Array.isArray(raw.faq)
    ? raw.faq.flatMap((entry): [string, string][] => {
        if (Array.isArray(entry) && entry.length >= 2) {
          return [[String(entry[0] ?? ""), String(entry[1] ?? "")]];
        }
        if (entry && typeof entry === "object") {
          const e = entry as Record<string, unknown>;
          const q = e.q ?? e.question;
          const a = e.a ?? e.answer;
          if (typeof q === "string" || typeof a === "string") {
            return [[String(q ?? ""), String(a ?? "")]];
          }
        }
        return [];
      })
    : [];
  const status = (["draft", "scheduled", "live", "trash"] as const).includes(
    raw.status as PostStatus
  )
    ? (raw.status as PostStatus)
    : "draft";
  return {
    ...raw,
    id: typeof raw.id === "string" ? raw.id : "",
    slug: typeof raw.slug === "string" ? raw.slug : "",
    title: typeof raw.title === "string" ? raw.title : "",
    description: typeof raw.description === "string" ? raw.description : "",
    category: typeof raw.category === "string" ? raw.category : "",
    date: typeof raw.date === "string" ? raw.date : todayIst(),
    updated: typeof raw.updated === "string" ? raw.updated : undefined,
    publishAt: typeof raw.publishAt === "string" ? raw.publishAt : null,
    status,
    readMins: typeof raw.readMins === "number" ? raw.readMins : 1,
    hero: typeof raw.hero === "string" ? raw.hero : "",
    heroAlt: typeof raw.heroAlt === "string" ? raw.heroAlt : "",
    keywords,
    bodyMd: typeof raw.bodyMd === "string" ? raw.bodyMd : "",
    faq,
    source: typeof raw.source === "string" ? raw.source : undefined,
    createdBy: typeof raw.createdBy === "string" ? raw.createdBy : undefined,
    updatedBy: typeof raw.updatedBy === "string" ? raw.updatedBy : undefined,
  };
}

function blankPost(): BlogPost {
  return normalizePost({
    // Stable id from the first keystroke: autosaves update one post
    // even while the slug is still being typed, never a new draft
    // per slug.
    id: crypto.randomUUID(),
    slug: "",
    title: "",
    description: "",
    category: "",
    date: todayIst(),
    publishAt: null,
    status: "draft",
    readMins: 1,
    hero: "",
    heroAlt: "",
    keywords: [],
    bodyMd: "",
    faq: [],
  });
}

function statusBadge(status: PostStatus) {
  const cls =
    status === "live"
      ? "border-[#5EEAD4]/40 bg-[#5EEAD4]/10 text-[#5EEAD4]"
      : status === "scheduled"
        ? "border-sky-300/40 bg-sky-300/10 text-sky-200"
        : status === "trash"
          ? "border-rose-400/40 bg-rose-400/10 text-rose-200"
          : "border-amber-300/40 bg-amber-300/10 text-amber-200";
  return (
    <span
      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${cls}`}
    >
      {status}
    </span>
  );
}

/** Inline **bold** rendering without dangerouslySetInnerHTML. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-extrabold text-bone">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

/** Simple markdown-ish preview: headings, lists, steps, callouts, images. */
function PreviewBody({ md }: { md: string }) {
  const blocks: ReactNode[] = [];
  const lines = md.split("\n");
  let i = 0;
  let key = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }
    if (line.startsWith("## ")) {
      blocks.push(
        <h2 key={key++} className="mt-8 font-display text-2xl font-extrabold text-bone">
          {inline(line.slice(3))}
        </h2>
      );
      i += 1;
      continue;
    }
    if (line.startsWith("### ")) {
      blocks.push(
        <h3 key={key++} className="mt-6 font-display text-lg font-extrabold text-bone">
          {inline(line.slice(4))}
        </h3>
      );
      i += 1;
      continue;
    }
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (img) {
      blocks.push(
        <figure key={key++} className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img[2]} alt={img[1]} className="w-full rounded-2xl border border-white/10" />
          {img[1] ? (
            <figcaption className="mt-2 text-center text-[13px] text-zinc-500">
              {img[1]}
            </figcaption>
          ) : null}
        </figure>
      );
      i += 1;
      continue;
    }
    if (line.startsWith("> ")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quote.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <div
          key={key++}
          className="mt-6 rounded-2xl border border-[#5EEAD4]/30 bg-[#5EEAD4]/[0.06] px-5 py-4 text-[15px] leading-relaxed text-teal-50"
        >
          {quote.map((q, qi) => (
            <p key={qi}>{inline(q)}</p>
          ))}
        </div>
      );
      continue;
    }
    if (/^[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*] /.test(lines[i].trim())) {
        items.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <ul key={key++} className="mt-4 list-disc space-y-2 pl-6 text-[15px] leading-relaxed text-zinc-300">
          {items.map((item, ii) => (
            <li key={ii}>{inline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }
    if (/^\d+[.)] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)] /.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)] /, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key++} className="mt-4 space-y-3">
          {items.map((item, ii) => (
            <li key={ii} className="flex gap-3 text-[15px] leading-relaxed text-zinc-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5EEAD4]/15 text-[12px] font-extrabold text-[#5EEAD4]">
                {ii + 1}
              </span>
              <span>{inline(item)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }
    const para: string[] = [line];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(## |### |> |[-*] |\d+[.)] |!\[)/.test(lines[i].trim())
    ) {
      para.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p key={key++} className="mt-4 text-[15px] leading-relaxed text-zinc-300">
        {inline(para.join(" "))}
      </p>
    );
  }
  if (blocks.length === 0) {
    return <p className="mt-4 text-zinc-500">Nothing written yet.</p>;
  }
  return <div>{blocks}</div>;
}

/** Editable-fields fingerprint for dirty checks. Server-derived fields
 *  (readMins, date, updated, blocks) are excluded: comparing them made
 *  every saved post look dirty again, so autosave looped on Saving. */
function fingerprint(post: BlogPost, keywords: string[]): string {
  return JSON.stringify({
    id: post.id,
    slug: post.slug || slugify(post.title),
    title: post.title,
    description: post.description,
    category: post.category,
    hero: post.hero,
    heroAlt: post.heroAlt,
    keywords,
    bodyMd: post.bodyMd,
    faq: post.faq.filter(([q, a]) => q.trim() || a.trim()),
    status: post.status,
    publishAt: post.publishAt ?? null,
  });
}

export default function BlogComposerPage() {
  const { token, actor, permissions, has, toast, confirm, promptText } =
    useAdmin();
  const canView =
    has("blogs.view") || permissions.some((p) => p.startsWith("blogs."));
  const canEdit = has("blogs.edit");
  const canPublish = has("blogs.publish");
  const canDelete = has("blogs.delete");

  const [posts, setPosts] = useState<BlogPost[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | PostStatus>("all");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<BlogPost | null>(null);
  const [keywordsText, setKeywordsText] = useState("");
  const [scheduleInput, setScheduleInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >("idle");
  const [previewOpen, setPreviewOpen] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // JSON of the last saved/loaded draft; autosave fires only past this.
  const baselineRef = useRef<string>("");
  // Saves are serialised through this chain, never dropped: a publish
  // click during an in-flight autosave queues behind it instead of
  // racing it (the autosave landing last used to revert live posts
  // back to draft).
  const saveChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const actingRef = useRef(false);
  const draftRef = useRef<BlogPost | null>(null);
  const [isNewDraft, setIsNewDraft] = useState(false);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const load = useCallback(async (): Promise<BlogPost[] | null> => {
    try {
      const res = await fetch("/api/admin/blog", {
        credentials: "same-origin",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json().catch(() => ({}))) as {
        posts?: Record<string, unknown>[];
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Could not load blog posts.");
        return null;
      }
      setError(null);
      const list = (json.posts ?? []).map(normalizePost);
      setPosts(list);
      return list;
    } catch {
      setError("Network error. Could not load blog posts.");
      return null;
    }
  }, [token]);

  const openPost = useCallback((post: BlogPost) => {
    setDraft(post);
    setKeywordsText(post.keywords.join(", "));
    setScheduleInput(toIstInput(post.publishAt));
    baselineRef.current = fingerprint(post, post.keywords);
    setIsNewDraft(!post.source);
    setSaveState("idle");
  }, []);

  useEffect(() => {
    if (!canView) return;
    void (async () => {
      const list = await load();
      if (list && list.length > 0) openPost(list[0]);
    })();
    // First load only; openPost/load are stable enough for this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canView]);

  const patch = useCallback((changes: Partial<BlogPost>) => {
    setDraft((d) => (d ? { ...d, ...changes } : d));
  }, []);

  const payloadFor = useCallback((post: BlogPost): BlogPost => {
    return {
      ...post,
      slug: post.slug || slugify(post.title),
      date: post.date || todayIst(),
      readMins: readMinsFor(post.bodyMd),
      keywords: keywordsText
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      faq: post.faq.filter(([q, a]) => q.trim() || a.trim()),
    };
  }, [keywordsText]);

  const doSave = useCallback(
    async (post: BlogPost, quiet = false): Promise<BlogPost | null> => {
      if (!canEdit) return null;
      setSaveState("saving");
      try {
        const payload = payloadFor(post);
        const res = await fetch("/api/admin/blog", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action: "save", post: payload }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          post?: Record<string, unknown>;
          error?: string;
        };
        if (!res.ok || !json.post) {
          const message = json.error ?? "Could not save the post.";
          setError(message);
          setSaveState("error");
          if (!quiet) toast(message, "error");
          return null;
        }
        const saved = normalizePost(json.post);
        setPosts((list) => {
          const current = list ?? [];
          const exists = current.some((p) => p.id === saved.id);
          return exists
            ? current.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...current];
        });
        // Adopt server fields (id, updated, status) without clobbering
        // anything typed while the save was in flight. If the editor
        // switched to another post meanwhile, leave it untouched: the
        // list above already carries the saved row.
        const current = draftRef.current;
        if (current && current.id === payload.id) {
          const typedDuringSave =
            fingerprint(current, payloadFor(current).keywords) !==
            fingerprint(payload, payload.keywords);
          setDraft(
            typedDuringSave
              ? {
                  ...current,
                  id: saved.id,
                  status: saved.status,
                  updated: saved.updated,
                  updatedAt: saved.updatedAt,
                  publishAt: saved.publishAt,
                }
              : saved
          );
          baselineRef.current = fingerprint(
            typedDuringSave ? { ...payload, id: saved.id } : saved,
            typedDuringSave ? payload.keywords : saved.keywords
          );
          if (!typedDuringSave) {
            setKeywordsText(saved.keywords.join(", "));
            setScheduleInput(toIstInput(saved.publishAt));
          }
          setSaveState("saved");
        }
        setError(null);
        if (!quiet) toast("Post saved.");
        return saved;
      } catch {
        setError("Network error. The post was not saved.");
        setSaveState("error");
        if (!quiet) toast("Network error. The post was not saved.", "error");
        return null;
      }
    },
    [canEdit, payloadFor, token, toast]
  );

  const save = useCallback(
    (post: BlogPost, quiet = false): Promise<BlogPost | null> => {
      const run = saveChainRef.current.then(
        () => doSave(post, quiet),
        () => doSave(post, quiet)
      );
      saveChainRef.current = run.catch(() => null);
      return run;
    },
    [doSave]
  );

  // Switching posts flushes a pending autosave first, so edits made
  // inside the 900ms window are never dropped by the timer cleanup.
  const switchPost = useCallback(
    (post: BlogPost) => {
      const current = draftRef.current;
      if (
        current &&
        current.id !== post.id &&
        canEdit &&
        (current.title.trim() || current.bodyMd.trim()) &&
        fingerprint(current, payloadFor(current).keywords) !==
          baselineRef.current
      ) {
        void save(current, true);
      }
      openPost(post);
    },
    [canEdit, openPost, payloadFor, save]
  );

  // Autosave: 900ms after edits, never on first load (baseline match).
  useEffect(() => {
    if (!draft || !canEdit || actingRef.current) return;
    const current = fingerprint(draft, payloadFor(draft).keywords);
    if (current === baselineRef.current) return;
    if (!draft.title.trim() && !draft.bodyMd.trim()) return;
    setSaveState("dirty");
    const timer = window.setTimeout(() => {
      // A publish/schedule/trash action owns the post now; a stale
      // autosave must not land after it and revert the status.
      if (!actingRef.current) void save(draft, true);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [draft, keywordsText, canEdit, payloadFor, save]);

  const act = useCallback(
    async (
      action: "publish" | "schedule" | "trash" | "restore" | "delete",
      extra: Record<string, unknown> = {}
    ): Promise<boolean> => {
      if (!draft) return false;
      actingRef.current = true;
      let post = draft;
      // Wait out any in-flight autosave, then save the latest edits,
      // so the action below is always the last write.
      await saveChainRef.current.catch(() => null);
      if (
        fingerprint(post, payloadFor(post).keywords) !== baselineRef.current
      ) {
        const saved = await save(post, true);
        if (!saved) {
          actingRef.current = false;
          return false;
        }
        post = saved;
      }
      setBusy(action);
      try {
        const res = await fetch("/api/admin/blog", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action, id: post.id, ...extra }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          post?: Record<string, unknown>;
          error?: string;
        };
        if (!res.ok) {
          const message = json.error ?? `Could not ${action} the post.`;
          setError(message);
          toast(message, "error");
          return false;
        }
        const list = await load();
        const fresh = json.post
          ? normalizePost(json.post)
          : list?.find((p) => p.id === post.id);
        if (fresh) openPost(fresh);
        else if (action === "delete") {
          setDraft(null);
          baselineRef.current = "";
        }
        return true;
      } catch {
        toast("Network error. Try again.", "error");
        return false;
      } finally {
        setBusy(null);
        actingRef.current = false;
      }
    },
    [draft, load, openPost, payloadFor, save, token, toast]
  );

  const uploadHero = async (file: File) => {
    setBusy("upload");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/blog/upload", {
        method: "POST",
        credentials: "same-origin",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      const json = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (!res.ok || !json.url) {
        toast(json.error ?? "Upload failed.", "error");
        return;
      }
      patch({ hero: json.url });
      toast("Hero image uploaded.");
    } catch {
      toast("Upload failed. Network error.", "error");
    } finally {
      setBusy(null);
    }
  };

  const insertIntoBody = (snippet: string, selectInside?: string) => {
    const el = bodyRef.current;
    if (!draft) return;
    if (!el) {
      patch({ bodyMd: `${draft.bodyMd}\n\n${snippet}\n` });
      return;
    }
    const start = el.selectionStart ?? draft.bodyMd.length;
    const end = el.selectionEnd ?? start;
    const selected = draft.bodyMd.slice(start, end);
    const text = snippet.replace("$SELECTION", selected || selectInside || "");
    const before = draft.bodyMd.slice(0, start);
    const after = draft.bodyMd.slice(end);
    const padBefore = before && !before.endsWith("\n\n") ? "\n\n" : "";
    const next = `${before}${padBefore}${text}\n\n${after.replace(/^\n+/, "")}`;
    patch({ bodyMd: next });
    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = before.length + padBefore.length + text.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const wrapSelection = (mark: string, placeholder: string) => {
    const el = bodyRef.current;
    if (!draft || !el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? start;
    const selected = draft.bodyMd.slice(start, end) || placeholder;
    const next =
      draft.bodyMd.slice(0, start) +
      mark +
      selected +
      mark +
      draft.bodyMd.slice(end);
    patch({ bodyMd: next });
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + mark.length, start + mark.length + selected.length);
    });
  };

  const categories = useMemo(
    () =>
      [...new Set((posts ?? []).map((p) => p.category).filter(Boolean))].sort(),
    [posts]
  );

  if (!canView) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5EEAD4]">
          Admin
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-bone">
          Blog composer
        </h1>
        <AdminCard className="mt-6">
          <h2 className="font-display text-lg font-extrabold text-bone">
            No blog access
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Your account does not have the{" "}
            <span className="font-mono text-zinc-200">blogs.view</span>{" "}
            permission, so posts are not shown here. Ask the owner to add blog
            access in Team access.
          </p>
        </AdminCard>
      </div>
    );
  }

  if (!posts && !error) {
    return (
      <div role="status" aria-label="Loading Blog composer">
        <div className="mb-8 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.svg"
            alt=""
            width={40}
            height={40}
            className="animate-pulse rounded-xl"
          />
          <span className="leading-tight">
            <span className="block font-display text-xl font-extrabold tracking-tight text-bone">
              MewMax
            </span>
            <span className="block text-sm font-semibold text-zinc-500">
              Loading Blog composer…
            </span>
          </span>
        </div>
        <AdminSkeleton rows={4} />
      </div>
    );
  }

  const all = posts ?? [];
  const counts = {
    all: all.length,
    draft: all.filter((p) => p.status === "draft").length,
    scheduled: all.filter((p) => p.status === "scheduled").length,
    live: all.filter((p) => p.status === "live").length,
    trash: all.filter((p) => p.status === "trash").length,
  };
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (p) =>
      (filter === "all" || p.status === filter) &&
      (!q || `${p.title} ${p.slug} ${p.category}`.toLowerCase().includes(q))
  );

  const words = draft ? wordCount(draft.bodyMd) : 0;
  const mins = draft ? readMinsFor(draft.bodyMd) : 1;
  const h2Count = draft
    ? draft.bodyMd.split("\n").filter((l) => l.trim().startsWith("## ")).length
    : 0;
  const keywordList = keywordsText.split(",").map((k) => k.trim()).filter(Boolean);
  const seoChecks = draft
    ? [
        {
          ok: draft.title.trim().length >= 30 && draft.title.trim().length <= 70,
          label: `Title 30 to 70 characters (${draft.title.trim().length})`,
        },
        {
          ok:
            draft.description.trim().length >= 120 &&
            draft.description.trim().length <= 170,
          label: `Description 120 to 170 characters (${draft.description.trim().length})`,
        },
        {
          ok: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug || slugify(draft.title)),
          label: "Slug is clean and readable",
        },
        { ok: Boolean(draft.hero.trim()), label: "Hero image set" },
        {
          ok: draft.heroAlt.trim().length >= 20,
          label: "Hero alt text describes the image",
        },
        { ok: keywordList.length >= 3, label: `At least 3 keywords (${keywordList.length})` },
        { ok: words >= 600, label: `Body at least 600 words (${words})` },
        { ok: h2Count >= 2, label: `At least 2 H2 sections (${h2Count})` },
        {
          ok: draft.faq.filter(([fq, fa]) => fq.trim() && fa.trim()).length >= 2,
          label: "At least 2 complete FAQ pairs",
        },
      ]
    : [];
  const seoPassed = seoChecks.filter((c) => c.ok).length;

  const publish = async () => {
    if (!draft) return;
    const ok = await confirm({
      title: "Publish this post?",
      body: `"${draft.title || "Untitled"}" goes live on the blog at mewmax.xyz/blog/${draft.slug || slugify(draft.title)}.`,
      confirmLabel: "Publish now",
    });
    if (!ok) return;
    if (await act("publish")) toast("Post published. It is live on the blog.");
  };

  const schedule = async () => {
    const publishAt = fromIstInput(scheduleInput);
    if (!publishAt) {
      toast("Pick a date and time first. Times are IST.", "error");
      return;
    }
    if (Date.parse(publishAt) <= Date.now()) {
      toast("That IST time is already past. Pick a future time.", "error");
      return;
    }
    if (await act("schedule", { publishAt })) {
      toast(`Scheduled for ${fmtDate(publishAt)} IST.`);
    }
  };

  const trash = async () => {
    if (!draft) return;
    const ok = await confirm({
      title: "Move to trash?",
      body: `"${draft.title || "Untitled"}" leaves the blog. You can restore it from the Trash filter.`,
      confirmLabel: "Move to trash",
      danger: true,
    });
    if (!ok) return;
    if (await act("trash")) toast("Post moved to trash.");
  };

  const deleteForever = async () => {
    if (!draft) return;
    const ok = await confirm({
      title: "Delete forever?",
      body: `"${draft.title || "Untitled"}" is deleted permanently. This cannot be undone.`,
      confirmLabel: "Delete forever",
      danger: true,
    });
    if (!ok) return;
    if (await act("delete")) toast("Post deleted forever.");
  };

  const saveLabel =
    saveState === "saving"
      ? "Saving…"
      : saveState === "dirty"
        ? "Unsaved changes, autosave on"
        : saveState === "saved"
          ? "Saved"
          : saveState === "error"
            ? "Save failed"
            : draft?.id
              ? "Autosave on"
              : "New post, autosave on";

  return (
    <div>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5EEAD4]">
        Admin · Build
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
            Blog composer
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Write on desktop, autosave as you type, schedule in IST, publish
            when it is ready.
            {!canEdit ? " View-only: creating needs the Create and edit blog drafts permission from the owner." : ""}
            {canEdit && !canPublish ? " Publishing needs blogs.publish." : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btnGhost} onClick={() => void load()}>
            Refresh
          </button>
          <button
            type="button"
            className={`${btnMint} disabled:cursor-not-allowed disabled:opacity-40`}
            disabled={!canEdit}
            title={canEdit ? "Create a new blog draft" : "Needs Create and edit blog drafts permission"}
            onClick={() => switchPost(blankPost())}
          >
            New post
          </button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        {/* Post list */}
        <AdminCard className="xl:sticky xl:top-24">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: `All ${counts.all}` },
              { value: "draft", label: `Draft ${counts.draft}` },
              { value: "scheduled", label: `Scheduled ${counts.scheduled}` },
              { value: "live", label: `Live ${counts.live}` },
              { value: "trash", label: `Trash ${counts.trash}` },
            ]}
          />
          <input
            className={`${inputCls} mt-4`}
            placeholder="Search title, slug or category…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search posts"
          />
          <ul className="mt-4 max-h-[calc(100vh-340px)] space-y-2 overflow-y-auto pr-1">
            {shown.map((post) => (
              <li key={post.id || post.slug}>
                <button
                  type="button"
                  onClick={() => switchPost(post)}
                  className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                    draft?.id && draft.id === post.id
                      ? "border-[#5EEAD4]/60 bg-[#5EEAD4]/[0.07]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/20"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="line-clamp-2 text-sm font-bold leading-snug text-bone">
                      {post.title || "Untitled"}
                    </span>
                    {statusBadge(post.status)}
                  </span>
                  <span className="mt-1.5 block truncate font-mono text-[11px] text-zinc-500">
                    /blog/{post.slug || "no-slug"}
                  </span>
                  <span className="mt-1 block text-[12px] text-zinc-500">
                    {post.category || "No category"} ·{" "}
                    {post.status === "scheduled" && post.publishAt
                      ? `Goes live ${fmtDate(post.publishAt)} IST`
                      : fmtDate(post.date)}
                    {post.updatedBy ? ` · by ${post.updatedBy}` : ""}
                  </span>
                </button>
              </li>
            ))}
            {shown.length === 0 ? (
              <li className="px-2 py-8 text-center text-sm text-zinc-500">
                {q
                  ? "No post matches that search."
                  : filter === "all"
                    ? "No posts yet. Start with New post."
                    : `No ${filter} posts.`}
              </li>
            ) : null}
          </ul>
        </AdminCard>

        {/* Editor */}
        {draft ? (
          <div className="min-w-0">
            <AdminCard>
              <div className="flex flex-wrap items-center gap-3">
                {statusBadge(draft.status)}
                <span
                  className={`text-[13px] font-bold ${
                    saveState === "error" ? "text-rose-300" : "text-zinc-400"
                  }`}
                  aria-live="polite"
                >
                  {saveLabel}
                </span>
                <span className="text-[13px] text-zinc-500">
                  {words} words · {mins} min read
                </span>
                {draft.source ? (
                  <span className="text-[13px] text-zinc-500">
                    Source: {draft.source}
                  </span>
                ) : null}
                <span className="ml-auto flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setPreviewOpen(true)}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={!canEdit || busy !== null || saveState === "saving"}
                    onClick={() => void save(draft)}
                  >
                    Save now
                  </button>
                </span>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <div className="lg:col-span-2">
                  <label className={labelCls} htmlFor="post-title">
                    Title
                  </label>
                  <input
                    id="post-title"
                    className={`${inputCls} font-display text-lg font-bold`}
                    placeholder="Post title"
                    value={draft.title}
                    disabled={!canEdit}
                    onChange={(e) => {
                      const title = e.target.value;
                      patch({
                        title,
                        slug:
                          isNewDraft &&
                          !draft.source &&
                          (!draft.slug || draft.slug === slugify(draft.title))
                            ? slugify(title)
                            : draft.slug,
                      });
                    }}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="post-slug">
                    Slug
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] transition focus-within:border-[#5EEAD4]/70">
                    <span className="shrink-0 border-r border-white/10 px-3 py-2.5 font-mono text-[12px] text-zinc-500">
                      mewmax.xyz/blog/
                    </span>
                    <input
                      id="post-slug"
                      className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-bone outline-none disabled:opacity-60"
                      placeholder="post-slug"
                      value={draft.slug}
                      disabled={!canEdit}
                      onChange={(e) => patch({ slug: e.target.value })}
                      onBlur={() => patch({ slug: slugify(draft.slug) })}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="post-category">
                    Category
                  </label>
                  <input
                    id="post-category"
                    className={inputCls}
                    placeholder="Category"
                    list="blog-categories"
                    value={draft.category}
                    disabled={!canEdit}
                    onChange={(e) => patch({ category: e.target.value })}
                  />
                  <datalist id="blog-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
                <div className="lg:col-span-2">
                  <label className={labelCls} htmlFor="post-description">
                    Description · {draft.description.trim().length} characters
                  </label>
                  <textarea
                    id="post-description"
                    className={`${inputCls} min-h-20 resize-y leading-relaxed`}
                    placeholder="One or two sentences that earn the click and describe the post honestly."
                    value={draft.description}
                    disabled={!canEdit}
                    onChange={(e) => patch({ description: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="post-hero">
                    Hero image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="post-hero"
                      className={inputCls}
                      placeholder="https://…"
                      value={draft.hero}
                      disabled={!canEdit}
                      onChange={(e) => patch({ hero: e.target.value })}
                    />
                    <button
                      type="button"
                      className={`${btnGhost} shrink-0`}
                      disabled={!canEdit || busy === "upload"}
                      onClick={() => fileRef.current?.click()}
                    >
                      {busy === "upload" ? "Uploading…" : "Upload"}
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      aria-label="Upload hero image"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void uploadHero(file);
                      }}
                    />
                  </div>
                  {draft.hero ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={draft.hero}
                      alt={draft.heroAlt || "Hero preview"}
                      className="mt-3 aspect-[16/9] w-full rounded-2xl border border-white/10 object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <label className={labelCls} htmlFor="post-hero-alt">
                    Hero alt text
                  </label>
                  <textarea
                    id="post-hero-alt"
                    className={`${inputCls} min-h-20 resize-y leading-relaxed`}
                    placeholder="Describe the image for screen readers and search."
                    value={draft.heroAlt}
                    disabled={!canEdit}
                    onChange={(e) => patch({ heroAlt: e.target.value })}
                  />
                  <label className={`${labelCls} mt-4`} htmlFor="post-keywords">
                    Keywords, comma separated
                  </label>
                  <input
                    id="post-keywords"
                    className={inputCls}
                    placeholder="mewing, jawline, debloat"
                    value={keywordsText}
                    disabled={!canEdit}
                    onChange={(e) => setKeywordsText(e.target.value)}
                  />
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls} htmlFor="post-date">
                        Date
                      </label>
                      <input
                        id="post-date"
                        type="date"
                        className={inputCls}
                        value={draft.date}
                        disabled={!canEdit}
                        onChange={(e) => patch({ date: e.target.value })}
                      />
                    </div>
                    <div>
                      <span className={labelCls}>Read time</span>
                      <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 text-sm font-bold text-bone">
                        {mins} min · {words} words
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="mt-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={labelCls + " mb-0 mr-2"}>Body, markdown</span>
                  <button type="button" className={toolBtn} disabled={!canEdit} onClick={() => insertIntoBody("## $SELECTION", "Section heading")}>
                    H2
                  </button>
                  <button type="button" className={toolBtn} disabled={!canEdit} onClick={() => wrapSelection("**", "bold text")}>
                    Bold
                  </button>
                  <button type="button" className={toolBtn} disabled={!canEdit} onClick={() => insertIntoBody("- First point\n- Second point\n- Third point")}>
                    List
                  </button>
                  <button type="button" className={toolBtn} disabled={!canEdit} onClick={() => insertIntoBody("1. **Step one.** What to do first.\n2. **Step two.** What comes next.\n3. **Step three.** How it ends.")}>
                    Steps
                  </button>
                  <button
                    type="button"
                    className={toolBtn}
                    disabled={!canEdit}
                    onClick={() => {
                      void (async () => {
                        const url = await promptText({
                          title: "Insert image",
                          body: "Paste the image URL. Upload hero images above, or use an existing MewMax image link.",
                          placeholder: "https://…",
                          confirmLabel: "Insert",
                        });
                        if (!url?.trim()) return;
                        const alt = await promptText({
                          title: "Image alt text",
                          body: "Describe the image in one line. It shows as the caption too.",
                          placeholder: "What the image shows",
                          confirmLabel: "Insert image",
                        });
                        insertIntoBody(`![${(alt ?? "").trim()}](${url.trim()})`);
                      })();
                    }}
                  >
                    Image
                  </button>
                  <button type="button" className={toolBtn} disabled={!canEdit} onClick={() => insertIntoBody("> **Note:** $SELECTION", "The one thing to remember.")}>
                    Callout
                  </button>
                  <button
                    type="button"
                    className={toolBtn}
                    disabled={!canEdit}
                    onClick={() => patch({ faq: [...draft.faq, ["", ""]] })}
                  >
                    FAQ
                  </button>
                </div>
                <textarea
                  ref={bodyRef}
                  aria-label="Post body in markdown"
                  className="mt-3 min-h-[540px] w-full resize-y rounded-2xl border border-white/10 bg-[#0a0a0c] px-5 py-4 font-mono text-[14px] leading-relaxed text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-[#5EEAD4]/70 disabled:opacity-60"
                  placeholder={"Write the post here.\n\n## First section\n\nStart with the honest point, then prove it."}
                  value={draft.bodyMd}
                  disabled={!canEdit}
                  onChange={(e) => patch({ bodyMd: e.target.value })}
                />
              </div>

              {/* FAQ */}
              <div className="mt-7">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-extrabold text-bone">
                    FAQ
                  </h2>
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={!canEdit}
                    onClick={() => patch({ faq: [...draft.faq, ["", ""]] })}
                  >
                    Add question
                  </button>
                </div>
                <div className="mt-3 space-y-3">
                  {draft.faq.map(([question, answer], index) => (
                    <div
                      key={index}
                      className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4"
                    >
                      <div className="flex gap-2">
                        <input
                          className={inputCls}
                          placeholder={`Question ${index + 1}`}
                          value={question}
                          disabled={!canEdit}
                          aria-label={`FAQ question ${index + 1}`}
                          onChange={(e) => {
                            const faq = [...draft.faq] as [string, string][];
                            faq[index] = [e.target.value, answer];
                            patch({ faq });
                          }}
                        />
                        <button
                          type="button"
                          className={`${btnDanger} shrink-0`}
                          disabled={!canEdit}
                          onClick={() =>
                            patch({
                              faq: draft.faq.filter((_, i) => i !== index),
                            })
                          }
                        >
                          Remove
                        </button>
                      </div>
                      <textarea
                        className={`${inputCls} mt-2 min-h-16 resize-y leading-relaxed`}
                        placeholder="Answer, plain and complete."
                        value={answer}
                        disabled={!canEdit}
                        aria-label={`FAQ answer ${index + 1}`}
                        onChange={(e) => {
                          const faq = [...draft.faq] as [string, string][];
                          faq[index] = [question, e.target.value];
                          patch({ faq });
                        }}
                      />
                    </div>
                  ))}
                  {draft.faq.length === 0 ? (
                    <p className="text-sm text-zinc-500">
                      No FAQ yet. Two or more real questions help search and
                      readers.
                    </p>
                  ) : null}
                </div>
              </div>

              {/* SEO checks */}
              <div className="mt-7 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="text-sm font-extrabold text-bone">
                  SEO checks · {seoPassed}/{seoChecks.length} passing
                </p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {seoChecks.map((check) => (
                    <li
                      key={check.label}
                      className="flex items-start gap-2 text-[13px] leading-snug"
                    >
                      <span
                        aria-hidden
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                          check.ok
                            ? "bg-[#5EEAD4] text-[#04201b]"
                            : "border border-amber-300/60 text-amber-200"
                        }`}
                      >
                        {check.ok ? "✓" : "!"}
                      </span>
                      <span className={check.ok ? "text-zinc-300" : "text-amber-100"}>
                        {check.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Publish controls */}
              <div className="mt-7 flex flex-wrap items-end gap-3 border-t border-white/10 pt-6">
                <div>
                  <label className={labelCls} htmlFor="post-schedule">
                    Schedule, IST (India time)
                  </label>
                  <input
                    id="post-schedule"
                    type="datetime-local"
                    className={inputCls}
                    value={scheduleInput}
                    disabled={!canPublish}
                    onChange={(e) => setScheduleInput(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={btnGhost}
                  disabled={!canPublish || busy !== null}
                  title={canPublish ? undefined : "Needs blogs.publish"}
                  onClick={() => void schedule()}
                >
                  {busy === "schedule" ? "Scheduling…" : "Schedule"}
                </button>
                {draft.status === "trash" ? (
                  <>
                    <button
                      type="button"
                      className={btnMint}
                      disabled={!canEdit || busy !== null}
                      onClick={() => {
                        void act("restore").then((ok) => {
                          if (ok) toast("Post restored to drafts.");
                        });
                      }}
                    >
                      {busy === "restore" ? "Restoring…" : "Restore"}
                    </button>
                    <button
                      type="button"
                      className={btnDanger}
                      disabled={!canDelete || busy !== null}
                      title={canDelete ? undefined : "Needs blogs.delete"}
                      onClick={() => void deleteForever()}
                    >
                      {busy === "delete" ? "Deleting…" : "Delete forever"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={btnMint}
                      disabled={!canPublish || busy !== null}
                      title={canPublish ? undefined : "Needs blogs.publish"}
                      onClick={() => void publish()}
                    >
                      {busy === "publish"
                        ? "Publishing…"
                        : draft.status === "live"
                          ? "Publish update"
                          : "Publish now"}
                    </button>
                    <button
                      type="button"
                      className={btnDanger}
                      disabled={!canDelete || busy !== null}
                      title={canDelete ? undefined : "Needs blogs.delete"}
                      onClick={() => void trash()}
                    >
                      {busy === "trash" ? "Trashing…" : "Move to trash"}
                    </button>
                  </>
                )}
                <p className="w-full text-[13px] text-zinc-500">
                  {draft.status === "scheduled" && draft.publishAt
                    ? `Scheduled to go live ${fmtDate(draft.publishAt)} IST. `
                    : ""}
                  {draft.createdBy ? `Created by ${draft.createdBy}. ` : ""}
                  {draft.updatedBy ? `Last edited by ${draft.updatedBy}. ` : ""}
                  {actor.kind === "mod"
                    ? "Your changes are saved under your name."
                    : ""}
                </p>
              </div>
            </AdminCard>
          </div>
        ) : (
          <AdminCard>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" width={36} height={36} className="rounded-lg" />
              <h2 className="font-display text-xl font-extrabold text-bone">
                MewMax blog
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Pick a post on the left, or start a new one. The composer
              autosaves every edit.
            </p>
            <button
              type="button"
              className={`${btnMint} mt-5`}
              disabled={!canEdit}
              onClick={() => switchPost(blankPost())}
            >
              New post
            </button>
          </AdminCard>
        )}
      </div>

      {/* Preview modal */}
      {previewOpen && draft ? (
        <div
          className="fixed inset-0 z-[80] overflow-y-auto bg-black/75 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Post preview"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="mx-auto max-w-3xl rounded-3xl border border-white/10 bg-[#0d0d10] p-6 shadow-2xl sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.svg" alt="" width={28} height={28} className="rounded-md" />
                <span className="font-display text-base font-extrabold text-bone">
                  MewMax
                </span>
                <span className="text-[12px] font-bold uppercase tracking-wide text-zinc-500">
                  Preview
                </span>
              </span>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setPreviewOpen(false)}
              >
                Close preview
              </button>
            </div>
            <p className="mt-8 text-[12px] font-extrabold uppercase tracking-[0.18em] text-[#5EEAD4]">
              {draft.category || "Blog"} · {mins} min read · {fmtDate(draft.date)}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-bone sm:text-4xl">
              {draft.title || "Untitled"}
            </h1>
            {draft.description ? (
              <p className="mt-4 text-base leading-relaxed text-zinc-400">
                {draft.description}
              </p>
            ) : null}
            {draft.hero ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.hero}
                alt={draft.heroAlt}
                className="mt-6 aspect-[16/9] w-full rounded-3xl border border-white/10 object-cover"
              />
            ) : null}
            <PreviewBody md={draft.bodyMd} />
            {draft.faq.filter(([fq, fa]) => fq.trim() || fa.trim()).length > 0 ? (
              <div className="mt-10 border-t border-white/10 pt-6">
                <h2 className="font-display text-2xl font-extrabold text-bone">
                  Frequently asked questions
                </h2>
                {draft.faq
                  .filter(([fq, fa]) => fq.trim() || fa.trim())
                  .map(([fq, fa], index) => (
                    <div key={index} className="mt-5">
                      <h3 className="font-display text-base font-extrabold text-bone">
                        {fq}
                      </h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-300">
                        {inline(fa)}
                      </p>
                    </div>
                  ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
