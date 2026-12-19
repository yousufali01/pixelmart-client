export type CategoryId =
  | "ui-kits"
  | "design-systems"
  | "code-templates"
  | "nextjs-saas"
  | "3d-icons"
  | "illustrations";

export interface Category {
  id: CategoryId;
  name: string;
  description: string;
  icon: string;
}

export interface Creator {
  username: string;
  name: string;
  tagline: string;
  location: string;
  verified: boolean;
  products: number;
  sales: number;
  rating: number;
  joined: string;
  initials: string;
  tone: "violet" | "navy" | "mint";
}

/** Public featured creator returned by GET /api/v1/creators. */
export interface FeaturedCreator {
  id: string;
  shopName: string;
  shopSlug: string;
  logoUrl: string;
  bio: string;
  productCount: number;
}

export interface Product {
  id?: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string[];
  /** Category slug from the backend (may be outside the built-in CategoryId set). */
  category: CategoryId | (string & {});
  price: number;
  originalPrice?: number;
  /** Units available in the catalog, when reported by the API. */
  stock?: number;
  /** Seller account id, for the public seller profile link. */
  sellerId?: string;
  /** Seller-written one-line summary ('' when none). */
  shortDescription?: string;
  /** Real product image URLs from the backend catalog. */
  thumbnailUrl?: string;
  galleryUrls?: string[];
  rating: number;
  reviews: number;
  sales: number;
  version: string;
  updatedAt: string;
  fileSize: string;
  formats: string[];
  license: "Personal" | "Commercial";
  creator: string;
  tags: string[];
  featured?: boolean;
  trending?: boolean;
  includes: string[];
}

export interface Review {
  id: string;
  author: string;
  initials: string;
  tone: "violet" | "navy" | "mint";
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
}

/** Public published review returned by GET /api/v1/reviews/recent. */
export interface RecentReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string | null;
  buyer: { name: string; image: string | null } | null;
  product: { title: string; thumbnailUrl: string } | null;
}

/** Sort keys accepted by GET /api/v1/products (listProductsQuerySchema). */
export type ApiSortKey = "newest" | "price-asc" | "price-desc" | "best-selling" | "rating";

/**
 * UI sort keys. "relevance" is the default and is never sent to the API
 * (the backend then orders by text score when searching, otherwise newest).
 */
export type SortKey = "relevance" | ApiSortKey;

export const API_SORT_KEYS: readonly ApiSortKey[] = [
  "newest",
  "price-asc",
  "price-desc",
  "best-selling",
  "rating",
];

export interface ProductQuery {
  q?: string;
  category?: string;
  sort?: SortKey;
  min?: number;
  max?: number;
  minRating?: number;
  /** File extensions, e.g. ["fig", "sketch"]; a product matches if it has any of them. */
  fileTypes?: string[];
  /** Seller account id: only that seller's approved products. */
  seller?: string;
  page?: number;
  limit?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/* ------------------------------------------------------ backend contracts */

/** `meta` returned by paginated backend list endpoints (utils/pagination.js). */
export interface ApiListMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  /** Assignment-named aliases of total / page / limit (newer backends). */
  totalResults?: number;
  currentPage?: number;
  pageSize?: number;
}

/** Standard backend envelope (utils/response.js). */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  meta?: ApiListMeta;
}

/** Public seller summary attached to public products (productService.publicSellerInfo). */
export interface ApiPublicSeller {
  id: string;
  name: string;
  image: string | null;
  shopName: string;
  shopSlug: string | null;
  bio: string;
  logoUrl: string;
  bannerUrl: string;
  links: unknown[];
  website: string;
}

/** Public product returned by /products, /products/:slug, /featured, /trending. */
export interface ApiPublicProduct {
  id: string;
  sellerId: string;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  category: string;
  tags: string[];
  price: number;
  currency: string;
  salePrice: number | null;
  /** Optional inventory figure; not every backend deployment exposes it. */
  stock?: number | null;
  thumbnailUrl: string;
  galleryUrls: string[];
  previewUrl: string | null;
  files: { fileName: string; sizeBytes: number; mimeType: string }[];
  fileSummary: { count: number; totalSizeBytes: number };
  version: string;
  changelog: string;
  status: string;
  stats: { salesCount: number; viewCount: number; revenue: number };
  rating: { avg: number; count: number };
  isFeatured: boolean;
  isTrending: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  seller?: ApiPublicSeller | null;
}

/** Published review returned by GET /products/:id/reviews (reviewService.sanitizeReview). */
export interface ProductReview {
  id: string;
  productId: string;
  buyerId: string;
  orderId: string;
  rating: number;
  title: string;
  comment: string;
  reply: { text: string; by: string; at: string } | null;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  buyer?: { id: string; name: string; image: string | null };
}

/** Category document returned by GET /categories. */
export interface ApiCategory {
  _id?: string;
  id?: string;
  name: string;
  slug: string;
  description?: string;
  productCount?: number;
}

/** Result of a fetch that may fail: lets pages render a real error state. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** GET /creators/:id — public seller profile (no contact details). */
export interface ApiSellerProfile {
  id: string;
  name: string;
  shopName: string;
  image: string | null;
  bio: string;
  productCount: number;
  joinedAt: string;
}
