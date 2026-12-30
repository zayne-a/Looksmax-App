import type { MetadataRoute } from "next";
import { LEARN } from "@/lib/learn";
import { GUIDES } from "@/lib/guides";
import { VAULT_GLOSSARY, VAULT_ALL_GUIDES } from "@/lib/vault";
import { SITE_URL as BASE } from "@/lib/site-url";
import { connection } from "next/server";
import { publicBlogPosts } from "@/lib/blog-store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
 await connection();
 const BLOG_POSTS = await publicBlogPosts();
 const core=["","/how-the-scan-works","/learn","/vault","/guides","/calculators","/creator","/blog","/faq","/about","/contact","/privacy","/terms","/cookies"];
 return [
  ...core.map(p=>({url:`${BASE}${p}`,lastModified:"2026-12-26",changeFrequency:"weekly" as const,priority:p===""?1:0.8})),
  ...BLOG_POSTS.map(p=>({url:`${BASE}/blog/${p.slug}`,lastModified:p.updated??p.date,changeFrequency:"monthly" as const,priority:0.8})),
  ...GUIDES.map(g=>({url:`${BASE}/guides/${g.slug}`,changeFrequency:"monthly" as const,priority:0.7})),
  ...LEARN.map(x=>({url:`${BASE}/learn/${x.slug}`,changeFrequency:"monthly" as const,priority:0.7})),
  ...VAULT_ALL_GUIDES.map(g=>({url:`${BASE}/vault/guides/${g.slug}`,changeFrequency:"monthly" as const,priority:0.7})),
  ...VAULT_GLOSSARY.map(x=>({url:`${BASE}/vault/${x.id}`,changeFrequency:"monthly" as const,priority:0.5})),
 ];
}
