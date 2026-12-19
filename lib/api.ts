import "server-only";

import { CATEGORIES } from "@/lib/data";
import { normalizeProduct } from "@/lib/product-normalize";
import {
  API_SORT_KEYS,
  type ApiCategory,
  type ApiEnvelope,
  type ApiPublicProduct,
  type ApiResult,
  type ApiSellerProfile,
  type ApiSortKey,
  type Product,
  type ProductPage,
  type ProductQuery,
  type ProductReview,
} from "@/lib/types";

/**
 * Public data access layer (server components only).
 * Talks to pixelmart-server `/api/v1/*`. Failed requests are surfaced to the
 * caller (error result, empty list or thrown error) — never replaced with
 * local fixture data.
 */

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "https://pixelmartserver-three.vercel.app"
).replace(/\/+$/, "");
const TIMEOUT_MS = 8000;
const REVALIDATE_SECONDS = 60;

export const EXPLORE_PAGE_SIZE = 12;
/** Backend pagination caps `limit` at 50. */
const MAX_LIMIT = 50;

export class ApiRequestError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiRequestError";
    this.status = status;
  }
}

async function apiFetch<T>(path: string): Promise<ApiEnvelope<T>> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/v1${path}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    throw new ApiRequestError(
      timedOut ? "The PixelMart API took too long to respond." : "Unable to reach the PixelMart API.",
      0
    );
  }

  let json: Partial<ApiEnvelope<T>> | null = null;
  try {
    json = (await res.json()) as Partial<ApiEnvelope<T>>;
  } catch {
    json = null;
  }

  if (!res.ok || !json || json.success === false) {
    throw new ApiRequestError(
      json?.message || `PixelMart API request failed (${res.status}).`,
      res.status
    );
  }

  return json as ApiEnvelope<T>;
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Unexpected error while contacting the PixelMart API.";
}

/* ------------------------------------------------------------- mapping */

/** Builds the query string for GET /products, dropping anything the API rejects. */
export function productSearchParams(query: ProductQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category && query.category !== "all") params.set("category", query.category);
  if (query.sort && (API_SORT_KEYS as readonly string[]).includes(query.sort)) {
    params.set("sort", query.sort as ApiSortKey);
  }
  if (query.min != null) params.set("min", String(query.min));
  if (query.max != null) params.set("max", String(query.max));
  if (query.minRating != null) params.set("minRating", String(query.minRating));
  if (query.fileTypes?.length) params.set("fileType", query.fileTypes.join(","));
  if (query.seller && /^[a-f0-9]{24}$/i.test(query.seller)) params.set("seller", query.seller);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(Math.min(query.limit, MAX_LIMIT)));
  return params;
}

export { normalizeProduct };

/* ------------------------------------------------------------- products */

export async function getProducts(query: ProductQuery = {}): Promise<ApiResult<ProductPage>> {
  const limit = query.limit ?? EXPLORE_PAGE_SIZE;
  const params = productSearchParams({ ...query, limit });
  try {
    const envelope = await apiFetch<ApiPublicProduct[]>(`/products?${params.toString()}`);
    const items = Array.isArray(envelope.data) ? envelope.data.map(normalizeProduct) : [];
    const meta = envelope.meta;
    const pageSize = meta?.pageSize ?? meta?.limit ?? limit;
    const total = meta?.totalResults ?? meta?.total ?? items.length;
    return {
      ok: true,
      data: {
        items,
        total,
        page: meta?.currentPage ?? meta?.page ?? Math.max(1, query.page ?? 1),
        pageSize,
        totalPages: meta?.totalPages ?? Math.max(1, Math.ceil(total / pageSize)),
      },
    };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

/**
 * Approved product by slug. Returns `null` when the API answers 404;
 * any other failure is thrown so the route's error boundary can render.
 */
export async function getProduct(slug: string): Promise<Product | null> {
  try {
    const envelope = await apiFetch<ApiPublicProduct>(`/products/${encodeURIComponent(slug)}`);
    return envelope.data ? normalizeProduct(envelope.data) : null;
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) return null;
    throw err;
  }
}

/** Real marketplace totals for public pages; a value is `null` when its request fails. */
export async function getMarketplaceStats(): Promise<{
  products: number | null;
  sellers: number | null;
  categories: number | null;
}> {
  const total = async (path: string) => {
    try {
      const envelope = await apiFetch<unknown[]>(path);
      const meta = envelope.meta;
      if (meta) return Number(meta.totalResults ?? meta.total ?? 0);
      return Array.isArray(envelope.data) ? envelope.data.length : null;
    } catch {
      return null;
    }
  };
  const [products, sellers, categories] = await Promise.all([
    total("/products?limit=1"),
    total("/creators?limit=1"),
    total("/categories"),
  ]);
  return { products, sellers, categories };
}

/** Public seller profile. `null` when the API answers 404 (unknown or inactive seller). */
export async function getSellerProfile(id: string): Promise<ApiSellerProfile | null> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  try {
    const envelope = await apiFetch<ApiSellerProfile>(`/creators/${id}`);
    return envelope.data ?? null;
  } catch (err) {
    if (err instanceof ApiRequestError && (err.status === 404 || err.status === 400)) return null;
    throw err;
  }
}

/** One page (max 50) of approved products. Empty on failure. */
export async function getAllProducts(limit = MAX_LIMIT): Promise<Product[]> {
  const result = await getProducts({ limit, sort: "newest" });
  if (!result.ok) {
    console.error("[api] getAllProducts failed:", result.error);
    return [];
  }
  return result.data.items;
}

async function getProductList(path: string, label: string): Promise<Product[]> {
  try {
    const envelope = await apiFetch<ApiPublicProduct[]>(path);
    return Array.isArray(envelope.data) ? envelope.data.map(normalizeProduct) : [];
  } catch (err) {
    console.error(`[api] ${label} failed:`, errorMessage(err));
    return [];
  }
}

/** Featured approved products. Empty on failure (the section renders its empty state). */
export function getFeatured(limit = 4): Promise<Product[]> {
  return getProductList(`/products/featured?limit=${limit}`, "getFeatured");
}

/** Trending approved products. Empty on failure (the section renders its empty state). */
export function getTrending(limit = 6): Promise<Product[]> {
  return getProductList(`/products/trending?limit=${limit}`, "getTrending");
}

/** Other approved products in the same category. Empty on failure. */
export async function getRelatedProducts(product: Product, limit = 3): Promise<Product[]> {
  if (!product.category) return [];
  const result = await getProducts({
    category: product.category,
    sort: "best-selling",
    limit: limit + 1,
  });
  if (!result.ok) {
    console.error("[api] getRelatedProducts failed:", result.error);
    return [];
  }
  return result.data.items.filter((p) => p.slug !== product.slug).slice(0, limit);
}

/* -------------------------------------------------------------- reviews */

export interface ProductReviewPage {
  items: ProductReview[];
  total: number;
}

/** Published reviews for a product, fetched by its MongoDB id. */
export async function getProductReviews(
  productId: string | undefined,
  limit = MAX_LIMIT
): Promise<ApiResult<ProductReviewPage>> {
  if (!productId) {
    return { ok: false, error: "This product has no reference ID, so reviews cannot be loaded." };
  }
  try {
    const envelope = await apiFetch<ProductReview[]>(
      `/products/${encodeURIComponent(productId)}/reviews?limit=${Math.min(limit, MAX_LIMIT)}`
    );
    const items = Array.isArray(envelope.data) ? envelope.data : [];
    return { ok: true, data: { items, total: envelope.meta?.total ?? items.length } };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

/* ----------------------------------------------------------- categories */

export async function getCategories(): Promise<ApiResult<ApiCategory[]>> {
  try {
    const envelope = await apiFetch<ApiCategory[]>("/categories");
    return { ok: true, data: Array.isArray(envelope.data) ? envelope.data : [] };
  } catch (err) {
    return { ok: false, error: errorMessage(err) };
  }
}

export interface CategoryCard {
  slug: string;
  name: string;
  description: string;
  /** CategoryIcon key: built-in icon for known slugs, generic otherwise. */
  icon: string;
  /** Approved products in this category (maintained by the backend). */
  productCount: number;
  /** Thumbnail of the category's most popular product ('' when it has none). */
  imageUrl?: string;
}

/** The category's most popular product that has an image, or ''. */
export async function getCategoryImage(slug: string): Promise<string> {
  const result = await getProducts({ category: slug, sort: "best-selling", limit: 4 });
  return result.ok ? (result.data.items.find((p) => p.thumbnailUrl)?.thumbnailUrl ?? "") : "";
}

/**
 * Live categories for display. Names, descriptions and counts come from the API;
 * only the icon key is taken from the built-in list when the slug is known.
 */
export async function getCategoryCards(): Promise<ApiResult<CategoryCard[]>> {
  const result = await getCategories();
  if (!result.ok) return result;
  return {
    ok: true,
    data: result.data.map((c) => {
      const builtIn = CATEGORIES.find((known) => known.id === c.slug);
      return {
        slug: c.slug,
        name: c.name,
        description: c.description || builtIn?.description || "",
        icon: builtIn?.icon ?? "sparkles",
        productCount: Number(c.productCount ?? 0),
      };
    }),
  };
}
