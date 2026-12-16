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

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT_MS = 4000;
const PAGE_SIZE = 6;

async function apiGet<T>(path: string, fallback: T): Promise<T> {
  if (!API_URL) return fallback;
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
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

  const fallback = (() => {
    const all = localFilter(query);
    const page = Math.max(1, query.page ?? 1);
    const start = (page - 1) * PAGE_SIZE;
    return {
      items: all.slice(start, start + PAGE_SIZE),
      total: all.length,
      page,
      pageSize: PAGE_SIZE,
    } satisfies ProductPage;
  })();

  return apiGet<ProductPage>(`/products?${params.toString()}`, fallback);
}

export async function getProduct(slug: string): Promise<Product | null> {
  return apiGet<Product | null>(
    `/products/${slug}`,
    MOCK_PRODUCTS.find((p) => p.slug === slug) ?? null
  );
}

export async function getAllProducts(): Promise<Product[]> {
  return apiGet<Product[]>("/products", MOCK_PRODUCTS);
}

export async function getFeatured(limit = 4): Promise<Product[]> {
  const all = await apiGet<Product[]>("/products?featured=1", MOCK_PRODUCTS);
  return all.filter((p) => p.featured).slice(0, limit);
}

export async function getTrending(limit = 6): Promise<Product[]> {
  const all = await apiGet<Product[]>("/products?sort=popular", MOCK_PRODUCTS);
  return [...all].sort((a, b) => b.sales - a.sales).slice(0, limit);
}

export async function getRelated(slug: string, limit = 3): Promise<Product[]> {
  const product = await getProduct(slug);
  if (!product) return [];
  const all = await apiGet<Product[]>("/products", MOCK_PRODUCTS);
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
