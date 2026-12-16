# PixelMart — Development Roadmap

> Planning document. Phased build order for `pixelmart-client`. Preserve existing code; add, don't rewrite.

## Phase 0 — Foundation (Day 1)
- [ ] Scaffold Next.js (App Router, TS, Tailwind, ESLint) in `pixelmart-client`; git init.
- [ ] Install & init shadcn/ui; map brand tokens to CSS variables (light + dark).
- [ ] Fonts (`next/font`), base layout (`app/layout.tsx`), `globals.css`, `lib/utils.ts`, `lib/types.ts`, `lib/constants.ts`.
- [ ] Build shared primitives: `Container`, `MotionSection`, `SectionHeading`, `Badge`, `ThemeToggle`, `SkeletonCard`.
- [x] **Logo deliverables:** provided PNG artwork converted to `logo.png` (light), `logo-dark.png` (dark), `logo-icon.png` (mark/favicon) + `Logo`/`LogoMark` components, metadata icons & OG image.
- [ ] Docs finalized (this file + the other three).

## Phase 1 — Shell & Marketing Core (Days 2–3)
- [ ] `Navbar` (sticky blur, Demo Accounts dropdown, mobile Sheet) + `Footer` (navy).
- [ ] **Homepage** (mirror reference, upgraded visuals):
  1. Hero — eyebrow chips (UI Kits, Code Templates, 3D…), gradient headline, dual CTA, floating product collage w/ Framer parallax
  2. **AI Asset Finder** — textarea + "Ask AI" (mock result → `/explore?q=`)
  3. Featured Products — 4-card grid + "View all"
  4. Trending Now — horizontal scroll row with rank numbers
  5. Featured Creators — avatar cards
  6. Why Choose PixelMart — 3 feature cards (verified, secure downloads, 90% revenue)
  7. Verified Customer Reviews — testimonial carousel
  8. Seller CTA band — violet→navy gradient
- [ ] `About`, `Contact` (form), `Privacy`, `Terms`, `404`, `loading.tsx`/`error.tsx`.
- [ ] Lighthouse pass + responsive QA at 360/768/1280.

## Phase 2 — Explore & Product Details (Days 4–5)
- [ ] **`/explore`**: `SearchBar`, `CategoryChips`, `FilterSidebar` (price, rating, sort), `SortBar`, responsive `ProductGrid`, pagination — all synced to URL params; skeletons while streaming.
- [ ] **`/product/[slug]`**: gallery w/ thumbnails + lightbox, title/rating/category, creator row, price card (Buy / Add to cart), description tabs (overview, files, license), reviews list, related products; `generateMetadata` + OG tags.
- [ ] `/creator/[username]` profile page.
- [ ] **Reviews on product page**: `RatingBreakdown`, `ReviewList`, `ReviewForm` (verified-buyer gating, optimistic star input); related-products row.
- [ ] `ProductCard` hover polish, empty/no-results state, error boundary.

## Phase 3 — Auth & Onboarding (Days 6–7)
- [ ] **`/login`**: split layout (form + brand panel), email/password, inline validation, demo-account quick-fill chips (Buyer/Seller/Admin), `?redirect=` handling, forgot-password link.
- [ ] **`/register`**: 2-step (account → role Buyer/Seller), password strength meter, terms checkbox, success → role-based redirect.
- [ ] Session plumbing: `getSession()`, auth store, `middleware.ts` route protection.
- [ ] **`/become-seller`**: not signed in → pitch + "Sign In to Apply"; signed in → application form (store name, bio, category, portfolio links) + submitted/pending/approved states.
- [ ] Toasts for errors/success (sonner/shadcn toast).

## Phase 4 — Dashboards (Days 8–11)
- [ ] `DashboardShell`: sidebar + topbar + `RoleGuard` + mobile drawer; shared `DataTable`, `StatCard`, `ChartCard`, `EmptyState`, `ConfirmDialog`.
- [ ] **Buyer** (`/dashboard/buyer`): overview stats, orders table, downloads library (signed-link buttons), reviews, settings.
- [ ] **Seller** (`/dashboard/seller`): revenue KPIs + line/bar chart (recharts), products CRUD (new/edit form: details, media upload, files, price), orders, earnings w/ 90% breakdown, store profile, reviews, settings; status badges (draft/pending/approved/rejected).
- [ ] **Admin** (`/dashboard/admin`): platform KPIs, product moderation (approve/reject + note), seller application queue, users/roles, orders/refunds, categories, settings.
- [ ] Role-mismatch redirect rules + loading/error states per route.

## Phase 5 — Checkout, Downloads, Reviews & AI (Days 12–15)
- [ ] **Stripe checkout**: cart store (Zustand persist) → `/checkout` (`OrderSummary`, coupon row, pay CTA) → `/api/checkout` creates Stripe Session → hosted Stripe → `/checkout/success` (verify order, mint success UI) / `/checkout/cancel`. Test card flow (4242…), webhook integration w/ server.
- [ ] **Secure downloads**: buyer `/dashboard/buyer/downloads` — `DownloadCard` with `POST /downloads/:orderId/:fileId` → signed short-lived URL; states: generating, success, expired→refresh, revoked (refund) disabled; license + file size display.
- [ ] **Reviews backend integration**: submit/edit/delete review, buyer "My reviews", seller review responses, admin moderation queue (hidden/flagged), recomputed averages.
- [ ] **AI recommendations**: homepage `AIAssetFinder` → `/api/ai/recommend` → `AIRecommendGrid` with "Why matched" chips; explore "Recommended for you" row; keyword fallback when AI unavailable; loading/skeleton + empty states.
- [ ] Refund-aware states: refunded order → downloads disabled, review prompt hidden.

## Phase 6 — Polish & Launch (Days 16–18)
- [ ] Framer motion pass: hero collage, staggered grids, tab/modal transitions, reduced-motion audit.
- [ ] Dark mode QA across all routes; contrast check (AA).
- [ ] SEO: sitemap, robots, OG/Twitter cards, `generateMetadata` coverage.
- [ ] Performance: image sizing, bundle analysis, font preload; perf ≥ 95.
- [ ] A11y sweep (keyboard nav, focus traps, landmarks), cross-browser (Chrome/Safari/Edge).
- [ ] API integration hardening with `pixelmart-server` (error states, retry, loading), env vars documented.
- [ ] Final README + screenshots.

## Route Build Order (summary)
`/` → shell/navbar/footer → `/explore` → `/product/[slug]` (+ reviews) → `/login` → `/register` → `/become-seller` → dashboards (buyer → seller → admin) → `/checkout` + secure downloads → AI recommendations → supporting pages → polish.

## Risks & Mitigations
| Risk | Mitigation |
|---|---|
| Server API not ready | `lib/api.ts` with typed mock fixtures behind a `USE_MOCK` flag |
| Scope creep on dashboards | Reuse `DataTable`/`StatCard`; ship buyer → seller → admin sequentially |
| Motion hurting perf | Lazy client islands; reduced-motion support; animate only transform/opacity |
| Auth complexity | Start with cookie session + middleware; swap provider later without touching pages |
| Stripe not configured | Hosted Checkout with test keys; mock order states until webhooks live on server |
| Signed URL expiry UX | Explicit DownloadCard states (generating/expired/revoked) + auto-refresh |
| AI endpoint unavailable | Keyword/tag fallback path so finder never breaks the UI |
