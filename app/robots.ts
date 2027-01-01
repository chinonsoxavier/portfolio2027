import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = (() => {
    const value = process.env.NEXT_PUBLIC_SITE_URL;
    if (value && /^https?:\/\//.test(value)) return value;
    return "https://example.com";
  })();

  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: `${origin}/sitemap.xml`,
  };
}
