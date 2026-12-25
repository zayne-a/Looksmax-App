import { normaliseSlug } from "@/lib/site-content";
import { resolvePublicSlug } from "@/lib/site-content-store";

/** mewmax.xyz/go/<slug> — short link redirect with click count. */

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug: raw } = await params;
  const slug = normaliseSlug(raw);
  if (!slug) return new Response("Not found", { status: 404 });
  const result = await resolvePublicSlug(slug, true);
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
