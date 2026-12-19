import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronRight, Package } from "lucide-react";

import { ProductCard } from "@/components/product/ProductCard";
import { getProducts, getSellerProfile } from "@/lib/api";

export const revalidate = 60;

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const seller = await getSellerProfile(id).catch(() => null);
  return { title: seller ? `${seller.shopName || seller.name} — Seller` : "Seller not found" };
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

export default async function SellerProfilePage({ params, searchParams }: Params) {
  const { id } = await params;
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const seller = await getSellerProfile(id);
  if (!seller) notFound();

  const result = await getProducts({ seller: id, sort: "best-selling", page, limit: 12 });
  const displayName = seller.shopName || seller.name;
  const joined = seller.joinedAt
    ? new Date(seller.joinedAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : null;
  const image = seller.image && /^https?:\/\//i.test(seller.image) ? seller.image : null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="transition-colors hover:text-primary">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <Link href="/explore" className="transition-colors hover:text-primary">Explore</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span aria-current="page" className="text-foreground">{displayName}</span>
      </nav>

      <section className="mt-6 flex flex-col gap-5 rounded-3xl border border-border/70 bg-card p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-2xl font-bold text-primary">
            {initials(displayName)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{displayName}</h1>
          {seller.shopName && seller.name && seller.shopName !== seller.name && (
            <p className="text-sm text-muted-foreground">by {seller.name}</p>
          )}
          {seller.bio && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{seller.bio}</p>}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5" aria-hidden />
              {seller.productCount} published {seller.productCount === 1 ? "product" : "products"}
            </span>
            {joined && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                Selling since {joined}
              </span>
            )}
          </div>
        </div>
      </section>

      <h2 className="mt-10 font-display text-xl font-bold tracking-tight">Products by {displayName}</h2>
      {!result.ok ? (
        <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {result.error}
        </p>
      ) : result.data.items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {page > 1 ? "There are no more products on this page." : "This seller has no approved products yet."}
        </p>
      ) : (
        <div>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.data.items.map((p) => (
              <ProductCard key={p.id ?? p.slug} product={p} />
            ))}
          </div>
        </div>
      )}
      {result.ok && result.data.totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3 text-sm">
          {page > 1 ? (
            <Link href={`/sellers/${id}${page > 2 ? `?page=${page - 1}` : ""}`} className="rounded-xl border border-border px-4 py-2 font-medium hover:border-primary/40 hover:text-primary">
              Previous
            </Link>
          ) : null}
          <span className="text-muted-foreground">
            Page {Math.min(page, result.data.totalPages)} of {result.data.totalPages}
          </span>
          {page < result.data.totalPages ? (
            <Link href={`/sellers/${id}?page=${page + 1}`} className="rounded-xl border border-border px-4 py-2 font-medium hover:border-primary/40 hover:text-primary">
              Next
            </Link>
          ) : null}
        </nav>
      )}
    </div>
  );
}
