import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
 return { rules:{userAgent:"*",allow:"/",disallow:["/admin","/portal","/creator","/api"]},
  sitemap:"https://looksmax-app-ten.vercel.app/sitemap.xml" };
}
