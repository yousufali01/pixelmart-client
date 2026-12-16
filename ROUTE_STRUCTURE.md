# PixelMart — Route Structure

> Planning document. Mirrors the reference site (pixel-mart-one.vercel.app) plus full dashboard coverage.

## Public / Marketing

| Route | Page | Rendering | Purpose |
|---|---|---|---|
| `/` | Home | SSG + client islands | Hero, AI Asset Finder, Featured, Trending, Creators, Why Choose, Reviews, Seller CTA |
| `/explore` | Explore Products | SSR (search params) | Filterable product catalog (search, category, price, sort, pagination) |
| `/product/[slug]` | Product Details | SSG + `generateMetadata` | Gallery, price, creator, reviews, related, download/buy CTA |
| `/creator/[username]` | Creator Profile | SSR | Store banner, bio, product grid, socials |
| `/about` | About Us | Static | Mission, stats, team/story |
| `/contact` | Contact | Static + client form | Contact form, support email, FAQ |
| `/privacy` | Privacy Policy | Static | Legal |
| `/terms` | Terms & Conditions | Static | Legal |
| `/become-seller` | Become a Seller | SSR (auth-aware) | Pitch + benefits (90% share, verified review, instant payouts); if not signed in → "Sign In to Apply" (`/login?redirect=/become-seller`); if signed in → application form (store name, bio, category, portfolio links) |
| `/search` | (alias) | — | Optional; merged into `/explore?q=` |

## Auth

| Route | Page | Notes |
|---|---|---|
| `/login` | Login | Email/password, demo accounts helper (Buyer/Seller/Admin), `?redirect=` support |
| `/register` | Register | Multi-step: account → role choice (Buyer / Seller) → verify |
| `/logout` | — | Route handler: clears session, redirects to `/` |
| `/forgot-password` | (optional) | Email reset flow |

## Dashboards (role-guarded by `dashboard/layout.tsx`)

Redirects: unauthenticated → `/login?redirect=<path>`; wrong role → their own dashboard or `/`.

### Buyer — `/dashboard/buyer`
| Route | Purpose |
|---|---|
| `/dashboard/buyer` | Overview: recent orders, spend stats, quick links |
| `/dashboard/buyer/orders` | Order list + status, receipt, re-download |
| `/dashboard/buyer/downloads` | Library of purchased assets, signed download links |
| `/dashboard/buyer/reviews` | Write/manage reviews |
| `/dashboard/buyer/settings` | Profile, password, notification prefs |

### Seller — `/dashboard/seller`
| Route | Purpose |
|---|---|
| `/dashboard/seller` | Overview: revenue, sales trend chart, pending reviews, store status |
| `/dashboard/seller/products` | Product table (draft/pending/approved/rejected), edit, delete |
| `/dashboard/seller/products/new` | Upload product form (details, media, files, pricing) |
| `/dashboard/seller/products/[id]/edit` | Edit product |
| `/dashboard/seller/orders` | Sales orders & buyer info |
| `/dashboard/seller/earnings` | Earnings, payout history, 90% share breakdown |
| `/dashboard/seller/store` | Store profile: banner, bio, links (used by application approval) |
| `/dashboard/seller/reviews` | Buyer reviews & responses |
| `/dashboard/seller/settings` | Account, payout method |

### Admin — `/dashboard/admin`
| Route | Purpose |
|---|---|
| `/dashboard/admin` | Platform KPIs: GMV, users, pending approvals, revenue |
| `/dashboard/admin/products` | Moderate submissions (approve/reject with notes) |
| `/dashboard/admin/sellers` | Review & approve/reject seller applications |
| `/dashboard/admin/users` | User list, role management, ban/unban |
| `/dashboard/admin/orders` | All orders, refunds |
| `/dashboard/admin/categories` | Manage categories/tags |
| `/dashboard/admin/reviews` | Moderated review queue |
| `/dashboard/admin/settings` | Platform settings (revenue share, feature flags) |

## Checkout, Downloads, Reviews, AI

| Route | Page | Notes |
|---|---|---|
| `/checkout` | Checkout | Cart summary, coupon, "Pay with Stripe" → hosted Stripe Checkout redirect; auth required |
| `/checkout/success` | Order success | Verify session server-side, show order + first download, confetti/mint success state |
| `/checkout/cancel` | Checkout cancelled | Retry CTA, cart preserved |
| `/dashboard/buyer/downloads` | Downloads library | Signed short-lived URLs, expiry notice, license info (see Phase 5) |
| `/product/[slug]#reviews` | Reviews section | Rating breakdown + list + form (verified buyers only) |
| `/dashboard/seller/reviews` | Seller reviews | Respond/moderate (seller) |
| `/api/ai/recommend` | Route handler | Proxies AI recommendation request (streams optional) |
| `/api/checkout` | Route handler | Creates Stripe Checkout Session (server SDK) |
| `/api/webhooks/stripe` | (server repo) | Not in client; documented for integration |

## Route Handlers / Special

| Path | Purpose |
|---|---|
| `/api/auth/[...nextauth]` or `/api/auth/session` | Session bridge (if needed) |
| `/sitemap.ts`, `/robots.ts` | SEO |
| `/not-found` | Custom 404 (branded) |
| `/error` | Global error boundary with retry |

## Navigation Map

```
Navbar: Logo | Explore · About · Contact | Become a Seller · Demo Accounts▾ | Login · Get Started
Mobile: Sheet drawer with same links + theme toggle
Footer: Marketplace / Legal / Contact columns + socials + © 2026

/ ──► /explore ──► /product/[slug] ──► Buy → /checkout (Stripe) ──► /checkout/success ──► /dashboard/buyer/downloads
  │                                  └─► #reviews (verified buyers)
  ├─► AI Asset Finder → POST /api/ai/recommend → results on /explore
  ──► /become-seller ──► (auth) application
  ──► /login · /register ──► role redirect:
        BUYER  → /dashboard/buyer
        SELLER → /dashboard/seller
        ADMIN  → /dashboard/admin
```

## Data / Param Conventions

- Explore filters in URL: `?q=&category=&min=&max=&sort=newest|price-asc|price-desc|popular&page=`
- Dashboard tabs via nested routes (never query-only), so links are shareable.
- `generateMetadata` on `/product/[slug]`, `/explore`, `/become-seller`.
- Every guarded page exports `dynamic = "force-dynamic"` when session-dependent.
