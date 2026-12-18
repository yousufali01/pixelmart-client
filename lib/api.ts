import "server-only";

import { MOCK_CREATORS, MOCK_PRODUCTS, MOCK_REVIEWS } from "@/lib/data";
import type {
  Creator,
  Product,
  ProductPage,
  ProductQuery,
  Review,
  SortKey,
} from "@/lib/types";

/**
 * Data access layer.
 * Uses NEXT_PUBLIC_API_URL (pixelmart-server) when configured, otherwise falls
 * back to local fixtures so the public site works before the API is live.
 */

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
const TIMEOUT_MS = 6000;
const PAGE_SIZE = 6;

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

async function apiGetEnvelope<T>(path: string): Promise<ApiEnvelope<T> | null> {
  if (!API_URL) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1${path}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiEnvelope<T>;
    if (json && json.success === false) return null;
    return json;
  } catch {
    return null;
  }
}

async function apiGet<T>(path: string, fallback: T): Promise<T> {
  const envelope = await apiGetEnvelope<T>(path);
  if (!envelope || envelope.data === undefined) return fallback;
  return envelope.data;
}

function normalizeProduct(raw: Record<string, unknown>): Product {
  const categoryRaw = raw.category;
  const category =
    typeof categoryRaw === "string"
      ? categoryRaw
      : (categoryRaw as { slug?: string } | null)?.slug || "ui-kits";

  const creatorRaw = raw.creator ?? raw.seller ?? raw.sellerId;
  const creatorObj =
    creatorRaw && typeof creatorRaw === "object"
      ? (creatorRaw as {
          shopName?: string;
          name?: string;
          username?: string;
          sellerProfile?: { shopName?: string };
        })
      : null;
  const creator =
    typeof creatorRaw === "string"
      ? creatorRaw
      : creatorObj?.shopName ||
        creatorObj?.sellerProfile?.shopName ||
        creatorObj?.name ||
        creatorObj?.username ||
        "PixelMart Creator";

  const ratingObj =
    raw.rating && typeof raw.rating === "object"
      ? (raw.rating as { avg?: number; count?: number })
      : null;
  const statsObj =
    raw.stats && typeof raw.stats === "object"
      ? (raw.stats as { salesCount?: number })
      : null;
  const fileSummaryObj =
    raw.fileSummary && typeof raw.fileSummary === "object"
      ? (raw.fileSummary as { totalSizeBytes?: number })
      : null;

  const basePrice = Number(raw.price ?? 0);
  const hasSale = raw.salePrice != null && Number(raw.salePrice) < basePrice;

  const sizeBytes = fileSummaryObj?.totalSizeBytes ?? 0;
  const fileSize =
    typeof raw.fileSize === "string" && raw.fileSize
      ? raw.fileSize
      : sizeBytes > 0
        ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
        : "Digital Archive";

  return {
    id: raw._id || raw.id ? String(raw._id || raw.id) : undefined,
    slug: String(raw.slug || raw._id || raw.id || ""),
    title: String(raw.title || "Untitled Product"),
    subtitle: String(
      raw.subtitle ||
        raw.shortDescription ||
        (typeof raw.description === "string" ? raw.description.slice(0, 90) : "")
    ),
    description: Array.isArray(raw.description)
      ? raw.description.map(String)
      : raw.description
        ? [String(raw.description)]
        : [],
    category: category as Product["category"],
    price: hasSale ? Number(raw.salePrice) : basePrice,
    originalPrice: hasSale
      ? basePrice
      : raw.originalPrice != null
        ? Number(raw.originalPrice)
        : undefined,
    rating: ratingObj ? Number(ratingObj.avg ?? 5) : Number(raw.rating ?? 5),
    reviews: ratingObj ? Number(ratingObj.count ?? 0) : Number(raw.reviews ?? 0),
    sales: statsObj ? Number(statsObj.salesCount ?? 0) : Number(raw.sales ?? raw.salesCount ?? 0),
    version: String(raw.version || "1.0.0"),
    updatedAt: String(raw.updatedAt || new Date().toISOString()).slice(0, 10),
    fileSize,
    formats: Array.isArray(raw.formats) ? raw.formats.map(String) : ["ZIP"],
    license: raw.license === "Commercial" ? "Commercial" : "Personal",
    creator,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    featured: Boolean(raw.featured ?? raw.isFeatured),
    trending: Boolean(raw.trending ?? raw.isTrending),
    includes: Array.isArray(raw.includes) ? raw.includes.map(String) : [],
  };
}

/* ------------------------------------------------------------------ local */

function localFilter(query: ProductQuery): Product[] {
  let items = [...MOCK_PRODUCTS];
  const q = query.q?.trim().toLowerCase();

  if (q) {
    items = items.filter((p) =>
      [p.title, p.subtitle, p.creator, p.tags.join(" ")]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }
  if (query.category && query.category !== "all") {
    items = items.filter((p) => p.category === query.category);
  }
  if (typeof query.min === "number") items = items.filter((p) => p.price >= query.min!);
  if (typeof query.max === "number") items = items.filter((p) => p.price <= query.max!);
  if (typeof query.rating === "number") items = items.filter((p) => p.rating >= query.rating!);

  const sort: SortKey = query.sort ?? "featured";
  items.sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return a.price - b.price;
      case "price-desc":
        return b.price - a.price;
      case "rating":
        return b.rating - a.rating || b.reviews - a.reviews;
      case "popular":
        return b.sales - a.sales;
      case "newest":
        return b.updatedAt.localeCompare(a.updatedAt);
      case "featured":
      default:
        return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.sales - a.sales;
    }
  });
  return items;
}

/* ------------------------------------------------------------------ public */

export async function getProducts(query: ProductQuery = {}): Promise<ProductPage> {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category && query.category !== "all") params.set("category", query.category);
  if (query.sort) params.set("sort", query.sort);
  if (query.min != null) params.set("min", String(query.min));
  if (query.max != null) params.set("max", String(query.max));
  if (query.rating != null) params.set("rating", String(query.rating));
  if (query.page) params.set("page", String(query.page));

  const envelope = await apiGetEnvelope<Record<string, unknown>[]>(`/products?${params.toString()}`);
  if (envelope && Array.isArray(envelope.data)) {
    const items = envelope.data.map(normalizeProduct);
    return {
      items,
      total: envelope.meta?.total ?? items.length,
      page: envelope.meta?.page ?? Math.max(1, query.page ?? 1),
      pageSize: envelope.meta?.limit ?? PAGE_SIZE,
    };
  }

  const all = localFilter(query);
  const page = Math.max(1, query.page ?? 1);
  const start = (page - 1) * PAGE_SIZE;
  return {
    items: all.slice(start, start + PAGE_SIZE),
    total: all.length,
    page,
    pageSize: PAGE_SIZE,
  };
}

export async function getProduct(slug: string): Promise<Product | null> {
  const envelope = await apiGetEnvelope<Record<string, unknown>>(`/products/${encodeURIComponent(slug)}`);
  if (envelope && envelope.data && typeof envelope.data === "object") {
    return normalizeProduct(envelope.data);
  }
  return MOCK_PRODUCTS.find((p) => p.slug === slug) ?? null;
}

export async function getAllProducts(): Promise<Product[]> {
  const envelope = await apiGetEnvelope<Record<string, unknown>[]>("/products");
  if (envelope && Array.isArray(envelope.data)) {
    return envelope.data.map(normalizeProduct);
  }
  return MOCK_PRODUCTS;
}

export async function getFeatured(limit = 4): Promise<Product[]> {
  const envelope = await apiGetEnvelope<Record<string, unknown>[]>(`/products/featured?limit=${limit}`);
  if (envelope && Array.isArray(envelope.data) && envelope.data.length > 0) {
    return envelope.data.map(normalizeProduct).slice(0, limit);
  }
  return MOCK_PRODUCTS.filter((p) => p.featured).slice(0, limit);
}

export async function getTrending(limit = 6): Promise<Product[]> {
  const envelope = await apiGetEnvelope<Record<string, unknown>[]>(`/products/trending?limit=${limit}`);
  if (envelope && Array.isArray(envelope.data) && envelope.data.length > 0) {
    return envelope.data.map(normalizeProduct).slice(0, limit);
  }
  return [...MOCK_PRODUCTS].sort((a, b) => b.sales - a.sales).slice(0, limit);
}

export async function getRelated(slug: string, limit = 3): Promise<Product[]> {
  const product = await getProduct(slug);
  if (!product) return [];
  const all = await getAllProducts();
  return all
    .filter((p) => p.slug !== slug && p.category === product.category)
    .slice(0, limit);
}

export async function getCreators(limit = 6): Promise<Creator[]> {
  return apiGet<Creator[]>("/creators", MOCK_CREATORS).then((list) => list.slice(0, limit));
}

export async function getCreator(username: string): Promise<Creator | null> {
  const list = await apiGet<Creator[]>("/creators", MOCK_CREATORS);
  return list.find((c) => c.username === username) ?? null;
}

export async function getProductReviews(slug: string): Promise<Review[]> {
  return apiGet<Review[]>(`/products/${slug}/reviews`, MOCK_REVIEWS.slice(0, 4));
}

/** Simple keyword matching used by the AI Asset Finder until /api/ai/recommend ships. */
export async function recommendAssets(prompt: string, limit = 3): Promise<Product[]> {
  const terms = prompt.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  const scored = MOCK_PRODUCTS.map((p) => {
    const haystack = [p.title, p.subtitle, p.category, p.tags.join(" "), p.description.join(" ")]
      .join(" ")
      .toLowerCase();
    const score = terms.reduce((acc, t) => acc + (haystack.includes(t) ? 1 : 0), 0);
    return { p, score };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  const hits = scored.slice(0, limit).map(({ p }) => p);
  return hits.length > 0 ? hits : (await getFeatured(limit)) as Product[];
}
