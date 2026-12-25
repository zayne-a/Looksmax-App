import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
 return { rules:{userAgent:"*",allow:"/",disallow:["/admin","/kv2","/portal","/api","/login","/signup"]},
  sitemap:"https://looksmax-app-ten.vercel.app/sitemap.xml" };
}
