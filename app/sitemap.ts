import { SITE } from "@/content/site";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = (() => {
    const value = process.env.NEXT_PUBLIC_SITE_URL;
    if (value && /^https?:\/\//.test(value)) return value;
    return SITE.siteUrl;
  })();

  return [
    {
      url: origin,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
