import type { MetadataRoute } from "next";
import { publicOrigin } from "@/server/seo";

export default function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  return origin ? {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/search"] },
    sitemap: `${origin}/sitemap.xml`,
  } : { rules: { userAgent: "*", disallow: "/" } };
}
