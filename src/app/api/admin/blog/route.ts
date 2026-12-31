import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-api";
import {
  adminBlogPosts,
  deleteStoredPost,
  isStalePostSave,
  listStoredPosts,
  markdownToBlocks,
  preservedSaveStatus,
  readMinsFor,
  saveStoredPost,
  slugify,
  validBlogSlug,
  type BlogStatus,
  type StoredBlogPost,
} from "@/lib/blog-store";
import { audit, clientIp, hasPermission, randomUUID } from "@/lib/team-access";


const notFound = () => NextResponse.json({ error: "Not found" }, { status: 404 });
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

/** Delete every other stored object carrying this post id. Slug
 *  renames and the old autosave race could leave the same post under
 *  two slugs; the admin list dedupes by id and would hide the copy. */
async function deleteDuplicateSlugObjects(id: string, keepSlug: string) {
  const stored = await listStoredPosts();
  await Promise.all(
    stored
      .filter((p) => p.id === id && p.slug !== keepSlug)
      .map((p) => deleteStoredPost(p.slug))
  );
}

function revalidateBlog(slug?: string) {
  for (const path of ["/blog", "/blog/feed.xml", "/sitemap.xml", ...(slug ? [`/blog/${slug}`] : [])]) {
    try {
      revalidatePath(path);
    } catch {
      // ISR window covers it.
    }
  }
}

export async function GET(req: Request) {
  const auth = await requireAdmin(req, ["blogs.view", "blogs.edit", "blogs.publish", "blogs.delete"]);
  if (!auth) return notFound();
  const posts = await adminBlogPosts();
  return NextResponse.json(
    { posts },
    { headers: { "Cache-Control": "no-store" } }
  );
}

function cleanPostInput(
  input: Record<string, unknown>,
  existing: StoredBlogPost | null,
  actorEmail: string
): StoredBlogPost | { error: string } {
  const title = typeof input.title === "string" ? input.title.trim().slice(0, 180) : "";
  if (!title) return { error: "Title is required." };
  const slugRaw = typeof input.slug === "string" && input.slug.trim() ? input.slug.trim() : slugify(title);
  if (!validBlogSlug(slugRaw)) return { error: "Slug must be lowercase letters, numbers and dashes." };
  // Slug locks once a post has been live.
  const slug =
    existing && (existing.status === "live" || existing.source === "migrated")
      ? existing.slug
      : slugRaw;
  let bodyMd = typeof input.bodyMd === "string" ? input.bodyMd.slice(0, 200_000) : "";
  const explicitFaq: [string, string][] = Array.isArray(input.faq)
    ? input.faq.flatMap((entry): [string, string][] => {
        if (Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "string") {
          const q = entry[0].trim().slice(0, 300);
          const a = entry[1].trim().slice(0, 2000);
          return q && a ? [[q, a]] : [];
        }
        return [];
      }).slice(0, 20)
    : [];
  const parsed = markdownToBlocks(bodyMd);
  const blocks = parsed.blocks;
  const faq = explicitFaq.length ? explicitFaq : parsed.faq;
  if (explicitFaq.length && !/^##\s+FAQ\s*$/im.test(bodyMd)) {
    bodyMd = `${bodyMd.trim()}\n\n## FAQ\n\n${explicitFaq.map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n")}\n`;
  }
  const now = new Date().toISOString();
  const status: BlogStatus =
    input.status === "draft" || input.status === "scheduled" || input.status === "live" || input.status === "trash"
      ? input.status
      : existing?.status ?? "draft";
  const publishAt =
    typeof input.publishAt === "string" && input.publishAt
      ? new Date(input.publishAt).toISOString()
      : existing?.publishAt ?? null;
  return {
    id: existing?.id ?? (typeof input.id === "string" && input.id ? input.id : randomUUID()),
    slug,
    title,
    description:
      typeof input.description === "string" ? input.description.trim().slice(0, 320) : "",
    category:
      typeof input.category === "string" && input.category.trim()
        ? input.category.trim().slice(0, 60)
        : "Guides",
    date: (publishAt ?? existing?.createdAt ?? now).slice(0, 10),
    updated: now.slice(0, 10),
    readMins: readMinsFor(bodyMd),
    hero: typeof input.hero === "string" ? input.hero.trim().slice(0, 2000) : existing?.hero ?? "",
    heroAlt:
      typeof input.heroAlt === "string" ? input.heroAlt.trim().slice(0, 240) : existing?.heroAlt ?? "",
    keywords: Array.isArray(input.keywords)
      ? input.keywords.filter((k): k is string => typeof k === "string").map((k) => k.trim()).filter(Boolean).slice(0, 12)
      : existing?.keywords ?? [],
    blocks,
    faq,
    status,
    publishAt,
    bodyMd,
    source: existing?.source ?? "composer",
    createdBy: existing?.createdBy ?? actorEmail,
    updatedBy: actorEmail,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
}

export async function POST(req: Request) {
  const auth = await requireAdmin(req, ["blogs.edit", "blogs.publish", "blogs.delete"]);
  if (!auth) return notFound();
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return bad("Invalid request");
  }
  const action = String(body.action ?? "");
  const ip = clientIp(req);
  const posts = await adminBlogPosts();
  const find = () =>
    posts.find((p) => p.id === body.id || p.slug === body.slug) ?? null;

  if (action === "save") {
    if (!hasPermission(auth.actor, "blogs.edit")) return notFound();
    const input =
      typeof body.post === "object" && body.post !== null
        ? (body.post as Record<string, unknown>)
        : {};
    const existing =
      posts.find((p) => input.id && p.id === input.id) ??
      posts.find((p) => p.slug === input.slug) ??
      null;
    // Stale autosave that started before publish landed: never let it
    // overwrite the live row. Return the current row so the composer
    // adopts live status instead of showing draft.
    if (existing && isStalePostSave(existing, input.updatedAt)) {
      return NextResponse.json({ ok: true, post: existing, stale: true });
    }
    if (
      existing &&
      (existing.status === "live" || existing.status === "scheduled") &&
      !hasPermission(auth.actor, "blogs.publish")
    ) {
      return bad("Publish permission is needed to edit a live or scheduled post.");
    }
    const cleaned = cleanPostInput(input, existing, auth.actor.email);
    if ("error" in cleaned) return bad(cleaned.error);
    // A mod without publish permission cannot save a post as live/scheduled.
    cleaned.status = preservedSaveStatus(existing, cleaned.status);
    if (cleaned.status !== "draft" && existing) {
      cleaned.publishAt = existing.publishAt;
    }
    if (
      (cleaned.status === "live" || cleaned.status === "scheduled") &&
      !hasPermission(auth.actor, "blogs.publish") &&
      existing?.status !== cleaned.status
    ) {
      cleaned.status = "draft";
      cleaned.publishAt = null;
    }
    const clash = posts.find((p) => p.slug === cleaned.slug && p.id !== cleaned.id);
    if (clash) return bad(`/${cleaned.slug} already exists. Choose another slug.`);
    if (!(await saveStoredPost(cleaned)))
      return NextResponse.json({ error: "Could not save post. Private storage unavailable." }, { status: 503 });
    // Slug renamed while drafting, or a duplicate from the old race:
    // remove every other slug object for this post id.
    await deleteDuplicateSlugObjects(cleaned.id, cleaned.slug);
    await audit(auth.actor.email, "blog.save", cleaned.slug, cleaned.status, ip);
    revalidateBlog(cleaned.slug);
    return NextResponse.json({ ok: true, post: cleaned });
  }

  const existing = find();
  if (!existing) return bad("Post not found.");

  if (action === "publish" || action === "schedule") {
    if (!hasPermission(auth.actor, "blogs.publish")) return notFound();
    const publishAt =
      action === "schedule"
        ? typeof body.publishAt === "string" && body.publishAt
          ? new Date(body.publishAt)
          : null
        : new Date();
    if (!publishAt || Number.isNaN(publishAt.getTime()))
      return bad("A valid schedule date and time is required.");
    const next: StoredBlogPost = {
      ...existing,
      status: action === "schedule" && publishAt.getTime() > Date.now() ? "scheduled" : "live",
      publishAt: publishAt.toISOString(),
      date: publishAt.toISOString().slice(0, 10),
      updated: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
      updatedBy: auth.actor.email,
    };
    if (!(await saveStoredPost(next)))
      return NextResponse.json({ error: "Could not publish post." }, { status: 503 });
    await deleteDuplicateSlugObjects(next.id, next.slug);
    await audit(auth.actor.email, `blog.${action}`, next.slug, next.publishAt ?? "", ip);
    revalidateBlog(next.slug);
    return NextResponse.json({ ok: true, post: next, url: `https://mewmax.xyz/blog/${next.slug}` });
  }

  if (action === "trash" || action === "restore" || action === "delete") {
    if (!hasPermission(auth.actor, "blogs.delete")) return notFound();
    if (action === "delete" && existing.status !== "trash")
      return bad("Move the post to trash before deleting it permanently.");
    const next: StoredBlogPost = {
      ...existing,
      status: action === "restore" ? "draft" : "trash",
      updatedAt: new Date().toISOString(),
      updatedBy: auth.actor.email,
    };
    if (action === "delete") {
      // Permanent delete writes a trash tombstone so a bundled post
      // with the same slug stays hidden instead of resurrecting.
      next.title = existing.title;
      next.bodyMd = "";
      next.blocks = [];
      next.faq = [];
    }
    if (!(await saveStoredPost(next)))
      return NextResponse.json({ error: "Could not update post." }, { status: 503 });
    await audit(auth.actor.email, `blog.${action}`, next.slug, "", ip);
    revalidateBlog(next.slug);
    return NextResponse.json({ ok: true, post: next });
  }

  return bad("Unknown action");
}
