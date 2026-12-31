import { BLOG_POSTS, type BlogBlock, type BlogPost } from "./blog.ts";
import {
  storeDelete,
  storeListJson,
  storePutBytes,
  storePutJson,
} from "./private-store.ts";

/**
 * Blog composer store (2026-12-30): posts are JSON objects in the
 * private R2 bucket, hero images in the public media bucket.
 * Publishing is a row update plus revalidation, never a deployment.
 * Bundled posts remain the fallback and are seeded into R2 on first
 * admin open with identical slugs and content.
 */

export type BlogStatus = "draft" | "scheduled" | "live" | "trash";

export interface StoredBlogPost extends BlogPost {
  id: string;
  status: BlogStatus;
  publishAt: string | null;
  bodyMd: string;
  source: "composer" | "migrated" | "auto";
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

const postKey = (slug: string) => `blog-posts/${slug}.json`;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function validBlogSlug(slug: unknown): slug is string {
  return typeof slug === "string" && /^[a-z0-9][a-z0-9-]{2,90}$/.test(slug);
}

export function blocksToMarkdown(blocks: BlogBlock[], faq: [string, string][]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case "h2":
        parts.push(`## ${block.text}`);
        break;
      case "p":
        parts.push(block.text);
        break;
      case "list":
        parts.push(block.items.map((i) => `- ${i}`).join("\n"));
        break;
      case "steps":
        parts.push(
          block.items.map(([t, text], i) => `${i + 1}. **${t}** — ${text}`).join("\n")
        );
        break;
      case "table":
        parts.push(
          [
            `| ${block.head.join(" | ")} |`,
            `| ${block.head.map(() => "---").join(" | ")} |`,
            ...block.rows.map((r) => `| ${r.join(" | ")} |`),
          ].join("\n")
        );
        break;
      case "image":
        parts.push(`![${block.alt}](${block.src} "${block.caption}")`);
        break;
      case "callout":
        parts.push(`> **${block.title}** ${block.text}`);
        break;
    }
  }
  if (faq.length) {
    parts.push("## FAQ");
    for (const [q, a] of faq) parts.push(`### ${q}\n\n${a}`);
  }
  return parts.join("\n\n");
}

export function markdownToBlocks(md: string): {
  blocks: BlogBlock[];
  faq: [string, string][];
} {
  const blocks: BlogBlock[] = [];
  const faq: [string, string][] = [];
  const chunks = md.replace(/\r\n/g, "\n").split(/\n{2,}/).map((c) => c.trim()).filter(Boolean);
  let inFaq = false;
  let faqQuestion: string | null = null;
  for (const chunk of chunks) {
    if (/^##\s+FAQ\s*$/i.test(chunk)) {
      inFaq = true;
      continue;
    }
    if (inFaq && chunk.startsWith("### ")) {
      faqQuestion = chunk.slice(4).trim();
      continue;
    }
    if (inFaq && faqQuestion) {
      faq.push([faqQuestion, chunk.replace(/\n/g, " ")]);
      faqQuestion = null;
      continue;
    }
    if (chunk.startsWith("## ")) {
      inFaq = false;
      blocks.push({ type: "h2", text: chunk.slice(3).trim() });
      continue;
    }
    const image = chunk.match(/^!\[([^\]]*)\]\((\S+)(?:\s+"([^"]*)")?\)$/);
    if (image) {
      blocks.push({
        type: "image",
        alt: image[1],
        src: image[2],
        caption: image[3] ?? image[1],
      });
      continue;
    }
    if (chunk.startsWith("> ")) {
      const text = chunk.replace(/^>\s?/gm, "").trim();
      const m = text.match(/^\*\*([^*]+)\*\*\s*([\s\S]*)$/);
      blocks.push(
        m
          ? { type: "callout", title: m[1].trim(), text: m[2].trim() }
          : { type: "callout", title: "Note", text }
      );
      continue;
    }
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every((l) => l.startsWith("|"))) {
      const cells = (line: string) =>
        line.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = cells(lines[0]);
      const rows = lines.slice(2).map(cells);
      if (head.length && rows.length) {
        blocks.push({ type: "table", head, rows });
        continue;
      }
    }
    if (lines.every((l) => /^[-*]\s+/.test(l))) {
      blocks.push({ type: "list", items: lines.map((l) => l.replace(/^[-*]\s+/, "")) });
      continue;
    }
    if (lines.every((l) => /^\d+\.\s+/.test(l))) {
      blocks.push({
        type: "steps",
        items: lines.map((l) => {
          const text = l.replace(/^\d+\.\s+/, "");
          const m = text.match(/^\*\*([^*]+)\*\*\s*[—-]\s*([\s\S]*)$/);
          return m ? [m[1].trim(), m[2].trim()] as [string, string] : [text, ""] as [string, string];
        }),
      });
      continue;
    }
    blocks.push({ type: "p", text: chunk.replace(/\n/g, " ") });
  }
  return { blocks, faq };
}

export function readMinsFor(md: string): number {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function bundledAsStored(post: BlogPost): StoredBlogPost {
  const now = `${post.date}T00:00:00.000Z`;
  return {
    ...post,
    id: `bundled-${post.slug}`,
    status: "live",
    publishAt: now,
    bodyMd: blocksToMarkdown(post.blocks, post.faq),
    source: "migrated",
    createdBy: "migrated",
    updatedBy: "migrated",
    createdAt: now,
    updatedAt: post.updated ? `${post.updated}T00:00:00.000Z` : now,
  };
}

export async function listStoredPosts(): Promise<StoredBlogPost[]> {
  try {
    const rows = await storeListJson<StoredBlogPost>("blog-posts/");
    return rows.filter((r) => r && validBlogSlug(r.slug) && typeof r.title === "string");
  } catch {
    return [];
  }
}

export async function saveStoredPost(post: StoredBlogPost): Promise<boolean> {
  return storePutJson(postKey(post.slug), post);
}

export async function deleteStoredPost(slug: string): Promise<boolean> {
  return storeDelete(postKey(slug));
}

/** A save carrying an older updatedAt than the stored row is a stale
 *  autosave that started before a publish/schedule/trash landed. */
export function isStalePostSave(
  existing: Pick<StoredBlogPost, "updatedAt">,
  inputUpdatedAt: unknown
): boolean {
  return (
    typeof inputUpdatedAt === "string" &&
    inputUpdatedAt !== "" &&
    existing.updatedAt > inputUpdatedAt
  );
}

/** Saving edits never downgrades a live/scheduled/trashed post back
 *  to draft; only the explicit publish/schedule/trash/restore
 *  actions change status. */
export function preservedSaveStatus(
  existing: Pick<StoredBlogPost, "status"> | null,
  requested: BlogStatus
): BlogStatus {
  if (existing && existing.status !== "draft" && requested === "draft") {
    return existing.status;
  }
  return requested;
}

/** Seed bundled posts into R2 once, uploading data-URI heroes to the
 *  public media bucket when possible. Existing rows always win. */
export async function seedExistingPosts(): Promise<StoredBlogPost[]> {
  const existing = await listStoredPosts();
  const have = new Set(existing.map((p) => p.slug));
  const seeded: StoredBlogPost[] = [];
  for (const post of BLOG_POSTS) {
    if (have.has(post.slug)) continue;
    const stored = bundledAsStored(post);
    if (stored.hero.startsWith("data:")) {
      const url = await uploadDataUriImage(stored.hero, `blog/${stored.slug}-hero`);
      if (url) stored.hero = url;
    }
    if (await saveStoredPost(stored)) seeded.push(stored);
  }
  return [...existing, ...seeded];
}

export async function uploadDataUriImage(
  dataUri: string,
  keyBase: string
): Promise<string | null> {
  const m = dataUri.match(/^data:(image\/(?:png|jpeg|webp|avif));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const ext = m[1].split("/")[1].replace("jpeg", "jpg");
  const bytes = Buffer.from(m[2], "base64");
  if (bytes.byteLength > 8_000_000) return null;
  return uploadMediaBytes(new Uint8Array(bytes), `${keyBase}.${ext}`, m[1]);
}

export async function uploadMediaBytes(
  bytes: Uint8Array,
  key: string,
  contentType: string
): Promise<string | null> {
  const mediaBucket = process.env.R2_MEDIA_BUCKET ?? "mewmax-media";
  const ok = await storePutBytes(key, bytes, contentType, mediaBucket);
  if (!ok) return null;
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "https://media.mewmax.xyz").replace(/\/$/, "");
  return `${base}/${key}`;
}

/** Public posts: stored live/scheduled-due rows override bundled by
 *  slug; trash hides a bundled post; DB failure falls back to bundled. */
export async function publicBlogPosts(now = new Date()): Promise<BlogPost[]> {
  const stored = await listStoredPosts();
  const bySlug = new Map<string, BlogPost>();
  for (const post of BLOG_POSTS) bySlug.set(post.slug, post);
  for (const post of stored) {
    const due =
      post.status === "live" ||
      (post.status === "scheduled" &&
        post.publishAt !== null &&
        new Date(post.publishAt).getTime() <= now.getTime());
    if (due) {
      bySlug.set(post.slug, {
        slug: post.slug,
        title: post.title,
        description: post.description,
        category: post.category,
        date: (post.publishAt ?? post.createdAt).slice(0, 10),
        updated: post.updatedAt.slice(0, 10),
        readMins: post.readMins,
        hero: post.hero,
        heroAlt: post.heroAlt,
        keywords: post.keywords,
        blocks: post.blocks,
        faq: post.faq,
      });
    } else if (post.status === "trash") {
      bySlug.delete(post.slug);
    }
  }
  return [...bySlug.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export async function publicBlogPost(slug: string): Promise<BlogPost | null> {
  const posts = await publicBlogPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}

/** Admin list: stored rows plus bundled posts not yet seeded. */
export async function adminBlogPosts(): Promise<StoredBlogPost[]> {
  const stored = await seedExistingPosts();
  const have = new Set(stored.map((p) => p.slug));
  const missing = BLOG_POSTS.filter((p) => !have.has(p.slug)).map(bundledAsStored);
  const byId = new Map<string, StoredBlogPost>();
  for (const post of [...stored, ...missing]) {
    const prev = byId.get(post.id);
    if (!prev || post.updatedAt > prev.updatedAt) byId.set(post.id, post);
  }
  return [...byId.values()].sort((a, b) =>
    (b.publishAt ?? b.createdAt).localeCompare(a.publishAt ?? a.createdAt)
  );
}
