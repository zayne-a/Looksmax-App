import type { MetadataRoute } from "next";
import { LEARN } from "@/lib/learn";
const BASE="https://looksmax-app-ten.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
 const core=["","/how-the-scan-works","/learn","/guides","/calculators","/about","/contact","/privacy","/terms","/cookies"];
 return [
  ...core.map(p=>({url:`${BASE}${p}`,changeFrequency:"weekly" as const,priority:p===""?1:0.8})),
  ...LEARN.map(x=>({url:`${BASE}/learn/${x.slug}`,changeFrequency:"monthly" as const,priority:0.7})),
 ];
}
