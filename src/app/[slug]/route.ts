import { normaliseSlug, renderPageHtml } from "@/lib/site-content";
import { resolvePublicSlug } from "@/lib/site-content-store";
import { SITE_URL } from "@/lib/site-url";

/**
 * mewmax.xyz/<slug> — admin-created custom page or short link.
 * Existing static routes always win over this dynamic segment, and
 * reserved slugs are rejected in admin, so nothing here can shadow
 * the real site. Pages are CDN-cacheable for 60s (publish also
 * revalidates); link redirects are never cached so clicks count.
 */

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: raw } = await params;
  const slug = normaliseSlug(raw);
  if (!slug) return new Response("Not found", { status: 404 });
  const result = await resolvePublicSlug(slug, true);
  if (result.kind === "page") {
    return new Response(renderPageHtml(result.page, SITE_URL), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  }
  if (result.kind === "link") {
    return new Response(null, {
      status: 302,
      headers: {
        Location: result.link.target,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  }
  return new Response("Not found", { status: 404 });
}
