# PixelMart — Frontend Architecture

> Planning document. No implementation yet.

## 1. Overview

PixelMart is a curated multi-vendor digital marketplace (UI kits, Next.js templates, 3D assets, design systems). The frontend is a Next.js App Router application with TypeScript, Tailwind CSS, shadcn/ui, and Framer Motion.

**Design tokens (brand)**

| Token | Value | Usage |
|---|---|---|
| `--background` | `#F6F7FB` | Page background (light) |
| `--foreground` / navy | `#10152B` | Primary text, dark surfaces, footer, dark theme bg |
| `--primary` / violet | `#7057FF` | Primary actions, accents, links, gradient stops |
| `--accent` / mint | `#18B88A` | Success, verified badges, positive metrics, secondary CTA |
| `--card` | `#FFFFFF` | Cards, panels |
| `--muted` | `#EEF0F7` | Muted surfaces, input backgrounds |
| `--border` | `#E4E7F0` | Hairline borders |

Violet↔navy gradients (`from-[#7057FF] to-[#10152B]`) for hero/CTA bands; mint used sparingly for trust signals.

## 2. Stack & Versions

- **Next.js 15+** (App Router, Server Components, Server Actions, `loading.tsx` / `error.tsx`)
- **TypeScript** strict mode
- **Tailwind CSS** (CSS variables theme, `darkMode: "class"` for light/dark)
- **shadcn/ui** (Radix primitives: button, card, input, dialog, dropdown, sheet, tabs, badge, skeleton, toast, avatar, etc.)
- **Framer Motion** — `motion` for entrance/layout animation, shared `MotionSection` wrapper
- **Zustand or React Context** for lightweight client state (cart, theme, demo auth)
- **TanStack Query (optional)** or plain `fetch` + Server Components for API calls to `pixelmart-server`

## 3. Directory Structure

```
pixelmart-client/
├── app/
│   ├── layout.tsx                 # Root layout: fonts, theme provider, Toaster
│   ├── globals.css                # Tailwind + CSS variables (brand tokens)
│   ├── page.tsx                   # Homepage
│   ├── explore/page.tsx
│   ├── product/[slug]/page.tsx
│   ├── checkout/page.tsx          # Stripe checkout (cart/single product)
│   ├── checkout/success/page.tsx
│   ├── checkout/cancel/page.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── become-seller/page.tsx
│   ├── about/page.tsx
│   ├── contact/page.tsx
│   ├── privacy/page.tsx
│   ├── terms/page.tsx
│   ├── dashboard/
│   │   ├── layout.tsx             # Role-guarded shell (sidebar + topbar)
│   │   ├── buyer/page.tsx
│   │   ├── seller/page.tsx
│   │   ├── seller/products/page.tsx
│   │   ├── seller/products/new/page.tsx
│   │   ├── seller/products/[id]/edit/page.tsx
│   │   ├── seller/earnings/page.tsx
│   │   ├── seller/store/page.tsx
│   │   ├── admin/page.tsx
│   │   ├── admin/products/page.tsx
│   │   ├── admin/users/page.tsx
│   │   ├── admin/sellers/page.tsx
│   │   └── admin/orders/page.tsx
│   ├── not-found.tsx
│   ├── loading.tsx
│   └── error.tsx
├── components/
│   ├── ui/                        # shadcn/ui primitives (generated)
│   ├── layout/                    # Navbar, Footer, MobileNav, DashboardSidebar, DashboardTopbar
│   ├── home/                      # Hero, AIFinder, FeaturedProducts, Trending, Creators, WhyChoose, Reviews, SellerCTA
│   ├── product/                   # ProductCard, ProductGrid, ProductGallery, PriceTag, RatingStars, CreatorRow
│   ├── explore/                   # FilterSidebar, SortBar, SearchBar, CategoryChips, Pagination
│   ├── checkout/                  # OrderSummary, PaymentForm (Stripe Elements), CouponRow, SuccessPanel
│   ├── reviews/                   # ReviewCard, ReviewForm, RatingBreakdown, ReviewList
│   ├── downloads/                 # DownloadCard, ExpiryNotice, LicenseInfo
│   ├── ai/                        # AIAssetFinder, AIRecommendGrid, PromptChips
│   ├── dashboard/                 # StatCard, ChartCard, DataTable, RoleGuard, EmptyState
│   ├── marketing/                 # Logo, LogoMark, SectionHeading, CTAButton, TestimonialCard
│   └── shared/                    # MotionSection, Container, Badge, Avatar, SkeletonCard, ThemeToggle
├── lib/
│   ├── utils.ts                   # cn(), formatters (price, date, number)
│   ├── constants.ts               # categories, demo accounts, nav links, plans
│   ├── types.ts                   # Product, User, Order, Seller, Review interfaces
│   └── api.ts                     # typed fetch wrapper → pixelmart-server
├── hooks/                         # useProducts, useCart, useAuth, useTheme, useMediaQuery
├── store/                         # zustand stores (auth, cart, filters)
├── public/
│   ├── PixelMart Digital Marketplace Logo.png  # original source artwork (2048×768, transparent)
│   ├── logo.png                   # full lockup, navy "Pixel" (light backgrounds)
│   ├── logo-dark.png              # full lockup, white "Pixel" (dark/navy backgrounds)
│   └── logo-icon.png              # isometric pixel-P mark — mark + favicon/apple-icon
├── FRONTEND_ARCHITECTURE.md, ROUTE_STRUCTURE.md,
│   COMPONENT_GUIDELINES.md, DEVELOPMENT_ROADMAP.md
└── tailwind.config.ts, components.json, tsconfig.json
```

## 4. Rendering Strategy

| Layer | Strategy |
|---|---|
| Marketing pages (home, about, contact, legal) | Server Components + static shell; client islands for motion/filters |
| Explore | Server-rendered list + client filter/sort controls (URL search params as source of truth) |
| Product details | Server Component with `generateMetadata` (OG tags), client gallery/lightbox |
| Auth pages | Client Components (form state, validation) |
| Dashboards | Client-side role guard + data tables; fetch via `lib/api.ts` |

Rules:
- Server Components by default; add `"use client"` only at the leaf that needs state/effects.
- No data fetching in `layout.tsx` beyond auth/session; use streaming with Suspense.
- `loading.tsx` skeletons per route for instant perceived performance.

## 5. State Management

- **Server state**: fetch in Server Components or via `lib/api.ts` (React Query if polling/dashboards need it).
- **Session/auth**: server-readable session cookie → `getSession()`; client mirror in `store/auth.ts` for UI only.
- **UI state**: URL search params (explore filters, pagination), Zustand (cart, sidebar, theme).
- **Theme**: `next-themes`, class strategy, default light (`#F6F7FB`), dark navy `#10152B`.

## 6. Design System Conventions

- All colors via CSS variables (`bg-background`, `text-foreground`, `bg-primary`, `text-accent`) so light/dark swap is automatic — no hardcoded hex in components except in `globals.css` and the logo SVGs.
- 8px spacing scale; section vertical rhythm `py-16 md:py-24`; `Container` = `mx-auto w-full max-w-7xl px-4 sm:px-6`.
- Radii: cards `rounded-2xl`, buttons `rounded-xl` (primary CTA `rounded-full` optional), badges `rounded-full`.
- Elevation: `shadow-sm` cards, `shadow-xl shadow-violet/10` for floating/hero elements, `ring-1 ring-border`.
- Typography: display font (e.g., `Sora`/`Plus Jakarta Sans`) for headings, `Inter` for body; `text-4xl md:text-6xl` hero.

## 7. Motion Guidelines (Framer Motion)

- Shared `MotionSection` (fade + 16px rise, `viewport once`, staggered children, 0.5s ease-out).
- Cards: hover `y: -6` + shadow lift; button press `scale: 0.97`.
- Respect `prefers-reduced-motion` (Framer `useReducedMotion` → disable transforms).
- Page-level transitions are avoided (App Router native navigation); only micro-interactions.

## 8. Accessibility & Responsive

- Semantic landmarks (`header/nav/main/footer`), skip-to-content link, focus-visible rings in violet.
- AA contrast: navy on white, white on violet/navy; mint only for large text/icons or paired with dark text.
- Breakpoints: `sm 640 / md 768 / lg 1024 / xl 1280`. Mobile-first: navbar → Sheet menu, dashboard sidebar → bottom/tab drawer.
- All interactive elements keyboard-reachable; dialogs trap focus (Radix default).

## 9. Performance

- `next/image` with remotePatterns for product art; `priority` on hero image.
- Fonts via `next/font/local` or `next/font/google` with `display: swap`.
- Route-level code splitting; Framer Motion loaded only where used (`"use client"` leaves).
- Target: Lighthouse ≥ 95 perf on home/explore, CLS < 0.1.

## 10. Commerce & Platform Features

**Stripe checkout**
- Flow: `Buy` → `POST /orders` (server creates order `PENDING`) → `POST /api/checkout` → Stripe Checkout Session (server-side `stripe` SDK) → redirect → `/checkout/success?session_id=` (verify via webhook/`GET /orders/:id`) or `/checkout/cancel`.
- Client uses Stripe Elements only if embedding inline checkout; default = hosted Stripe Checkout (less PCI surface).
- Webhooks (`checkout.session.completed`, `payment_intent.failed`) live on the **server** repo; frontend only renders order status (pending/paid/failed) and refetches on success page.
- Cart stored in Zustand + persisted; single-product "Buy now" skips cart.
- Coupon codes validated server-side before session creation.

**Secure downloads**
- After payment: order → entitlement → buyer's `/dashboard/buyer/downloads` library.
- Download buttons call `POST /downloads/:orderId/:fileId` → server returns **short-lived signed URL** (e.g., 5 min expiry) → open in new tab; no raw file URLs ever in client code.
- UI states: `Download` → `Generating link…` → opens; `Expired` → refresh button; `Revoked` (refund) → disabled with notice.
- Show license type (personal/commercial) and per-file size next to each link.

**Reviews**
- Only verified buyers (paid order containing the product) can review; one review per product per buyer, editable.
- Product page: `RatingBreakdown` (avg + 5→1 bars), `ReviewList`, `ReviewForm` (stars + title/body) — form is a client island; submit via Server Action/API.
- Seller/admin moderation: hidden reviews flagged; rating average recomputed server-side.

**AI recommendations**
- `AI Asset Finder` on homepage + `/explore` sidebar: user describes project → `POST /ai/recommend` (server calls LLM w/ product embeddings/categories) → ranked product IDs → render `AIRecommendGrid` with "Why matched" chips.
- Fallback: keyword/tag matching if AI endpoint unavailable (graceful degradation, no broken UI).
- Explore also has "Recommended for you" row (collaborative/tag-based) when logged out or no prompt.

## 11. Integration with pixelmart-server

- Base URL `process.env.NEXT_PUBLIC_API_URL` (dev proxy via `next.config` rewrites to avoid CORS).
- Endpoints planned: `/auth/*`, `/products`, `/products/:slug`, `/orders`, `/checkout` (Stripe session), `/downloads/*` (signed URLs), `/reviews`, `/ai/recommend`, `/sellers/apply`, `/admin/*`, `/uploads`.
- Auth via httpOnly cookie; roles: `BUYER`, `SELLER`, `ADMIN` → route guards in `dashboard/layout.tsx`.
- Server env (server repo): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, download URL expiry config.
