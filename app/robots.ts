import { SITE } from "@/content/site";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = (() => {
    const value = process.env.NEXT_PUBLIC_SITE_URL;
    if (value && /^https?:\/\//.test(value)) return value;
    return SITE.siteUrl;
  })();

  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${origin}/sitemap.xml`,
  };
}
