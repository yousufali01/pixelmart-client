import type { MetadataRoute } from "next";

import { getAllProducts } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://pixelmartclient.vercel.app").replace(
    /\/+$/,
    ""
  );
  const staticRoutes = ["", "/explore", "/categories", "/about", "/contact", "/become-seller", "/privacy", "/terms"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
    })
  );

  const products = await getAllProducts();
  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    lastModified: new Date(p.updatedAt || Date.now()),
  }));

  return [...staticRoutes, ...productRoutes];
}
