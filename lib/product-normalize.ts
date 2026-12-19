import type { ApiPublicProduct, Product } from "@/lib/types";

/* Shared by server components (lib/api) and client components (AI Asset Finder). */

/** Maps a backend public product onto the UI `Product` shape. */
export function normalizeProduct(raw: Partial<ApiPublicProduct>): Product {
  const basePrice = Number(raw.price ?? 0);
  const hasSale = raw.salePrice != null && Number(raw.salePrice) < basePrice;
  const description = typeof raw.description === "string" ? raw.description : "";
  const paragraphs = description
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const shortDescription = typeof raw.shortDescription === "string" ? raw.shortDescription.trim() : "";
  const sizeBytes = raw.fileSummary?.totalSizeBytes ?? 0;
  // `null`/missing stock means unlimited; 0 is a real sold-out state.
  const rawStock = raw.stock === null || raw.stock === undefined ? NaN : Number(raw.stock);
  const stock = Number.isFinite(rawStock) && rawStock >= 0 ? Math.floor(rawStock) : undefined;
  const formats = [
    ...new Set(
      (raw.files ?? [])
        .map((f) => f.fileName?.split(".").pop()?.toUpperCase())
        .filter((ext): ext is string => Boolean(ext))
    ),
  ];

  return {
    id: raw.id ? String(raw.id) : undefined,
    slug: String(raw.slug ?? ""),
    title: String(raw.title || "Untitled Product"),
    subtitle: shortDescription || description.slice(0, 90),
    shortDescription,
    sellerId: raw.sellerId ? String(raw.sellerId) : raw.seller?.id ? String(raw.seller.id) : undefined,
    description: paragraphs,
    category: String(raw.category || ""),
    price: hasSale ? Number(raw.salePrice) : basePrice,
    originalPrice: hasSale ? basePrice : undefined,
    stock,
    thumbnailUrl: String(raw.thumbnailUrl || ""),
    galleryUrls: Array.isArray(raw.galleryUrls) ? raw.galleryUrls.map(String).filter(Boolean) : [],
    rating: Number(raw.rating?.avg ?? 0),
    reviews: Number(raw.rating?.count ?? 0),
    sales: Number(raw.stats?.salesCount ?? 0),
    version: String(raw.version || "1.0.0"),
    updatedAt: String(raw.updatedAt || raw.createdAt || "").slice(0, 10),
    fileSize: sizeBytes > 0 ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB` : "Digital download",
    formats: formats.length > 0 ? formats : ["ZIP"],
    license: "Personal",
    creator: raw.seller?.shopName || raw.seller?.name || "PixelMart Creator",
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    featured: Boolean(raw.isFeatured),
    trending: Boolean(raw.isTrending),
    includes: [],
  };
}
