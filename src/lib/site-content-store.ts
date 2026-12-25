import { serviceClient, type AdminClient } from "@/lib/admin-api";
import {
  parseLinks, parsePages, parseSubdomains,
  type CustomPage, type ShortLink, type SubdomainPlan,
} from "@/lib/site-content";

/** app_settings storage for admin-managed pages/links/subdomains. */

export const PAGES_KEY = "custom_pages";
export const LINKS_KEY = "short_links";
export const SUBDOMAINS_KEY = "subdomain_plans";

async function readKey(admin: AdminClient, key: string): Promise<unknown> {
  const { data } = await admin
    .from("app_settings").select("value").eq("key", key).maybeSingle();
  return data?.value ?? null;
}

export async function readSiteContent(admin: AdminClient) {
  const [pages, links, subdomains] = await Promise.all([
    readKey(admin, PAGES_KEY), readKey(admin, LINKS_KEY), readKey(admin, SUBDOMAINS_KEY),
  ]);
  return {
    pages: parsePages(pages),
    links: parseLinks(links),
    subdomains: parseSubdomains(subdomains),
  };
}

export async function writeKey(
  admin: AdminClient, key: string, value: unknown, updatedBy: string
): Promise<boolean> {
  const { error } = await admin.from("app_settings").upsert(
    { key, value, updated_at: new Date().toISOString(), updated_by: updatedBy },
    { onConflict: "key" }
  );
  return !error;
}

export type PublicSlugResult =
  | { kind: "page"; page: CustomPage }
  | { kind: "link"; link: ShortLink }
  | { kind: "none" };

/** Resolve a public slug. Published page wins over a link with the
 *  same slug (admin API prevents creating both, this is a backstop).
 *  Link clicks are counted best-effort: a failed count write never
 *  blocks the redirect. */
export async function resolvePublicSlug(
  slug: string, countClick: boolean
): Promise<PublicSlugResult> {
  const admin = serviceClient();
  if (!admin) return { kind: "none" };
  try {
    const { pages, links } = await readSiteContent(admin);
    const page = pages.find((p) => p.slug === slug && p.published);
    if (page) return { kind: "page", page };
    const link = links.find((l) => l.slug === slug && l.enabled);
    if (!link) return { kind: "none" };
    if (countClick) {
      const next = links.map((l) =>
        l.slug === slug ? { ...l, clicks: l.clicks + 1 } : l
      );
      void writeKey(admin, LINKS_KEY, next, "click-counter").catch(() => undefined);
    }
    return { kind: "link", link };
  } catch {
    return { kind: "none" };
  }
}

export type { CustomPage, ShortLink, SubdomainPlan };
