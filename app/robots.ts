import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://pixelmartclient.vercel.app").replace(
    /\/+$/,
    ""
  );
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/categories", "/about", "/contact", "/become-seller"],
        disallow: ["/dashboard/", "/checkout/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
