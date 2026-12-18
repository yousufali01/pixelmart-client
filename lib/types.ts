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
  category: CategoryId;
  price: number;
  originalPrice?: number;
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

export type SortKey =
  | "featured"
  | "popular"
  | "rating"
  | "price-asc"
  | "price-desc"
  | "newest";

export interface ProductQuery {
  q?: string;
  category?: CategoryId | "all";
  sort?: SortKey;
  min?: number;
  max?: number;
  rating?: number;
  page?: number;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}
