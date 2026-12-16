# PixelMart — Component Guidelines

> Planning document. Defines the component system, conventions, and the logo spec.

## 1. Principles

1. **Server-first** — components are Server Components unless they need state, effects, or browser APIs.
2. **Composition over config** — small primitives + slots; avoid giant prop-driven "PageBuilder" components.
3. **One source of truth for style** — tokens via CSS variables + Tailwind aliases; never hardcode brand hex in JSX.
4. **Accessible by default** — semantic HTML, labels, focus states, ARIA only where semantics fall short.
5. **Motion is polish, not structure** — content readable with JS/motion disabled.

## 2. Layers

| Layer | Location | Rules |
|---|---|---|
| Primitives (shadcn/ui) | `components/ui/` | Generated, editable, no brand copy inside. Keep close to upstream. |
| Shared | `components/shared/` | Zero business logic; used by every route. |
| Layout | `components/layout/` | Shell pieces; know nothing about page data. |
| Domain | `components/home`, `product`, `explore`, `dashboard`, `marketing` | Own their data via props from a page/server fetch. |
| Pages | `app/**/page.tsx` | Wire data → components; minimal JSX. |

## 3. Shared Primitives (build first)

| Component | API (sketch) | Notes |
|---|---|---|
| `Container` | `className?`, children | `mx-auto w-full max-w-7xl px-4 sm:px-6` |
| `MotionSection` | `delay?`, `y?`, `className?`, as? | Fade+rise, `viewport once`, honors `useReducedMotion` |
| `SectionHeading` | `eyebrow?`, `title`, `description?`, `align?` | Centered/left section headers used across home |
| `ButtonLink` | shadcn `Button` + `Link` (asChild) | Variants: `default` (violet), `outline`, `ghost`, `mint` |
| `Badge` | `variant: mint \| violet \| navy \| outline` | e.g. "Verified", "Pending" |
| `ProductCard` | `product: Product` | Image, category chip, title, creator, rating, price, hover lift |
| `StatCard` | `label, value, delta?, icon, tone?` | Dashboard KPI, mint for +, navy for neutral |
| `EmptyState` | `icon, title, description, action?` | Consistent dashboards empty states |
| `SkeletonCard` | — | Matches `ProductCard` dimensions for loading |
| `ThemeToggle` | — | Light/dark switch, localStorage + `next-themes` |
| `Logo`, `LogoMark` | `className?`, `markOnly?` | See §7 |
| `ReviewCard` | `review: Review` | Avatar, stars, verified-buyer chip, body, date |
| `RatingBreakdown` | `avg, counts[5]` | Bars 5→1, mint fill, count totals |
| `ReviewForm` | `productId` | Star picker + title/body; disabled state for non-buyers with sign-in CTA |
| `DownloadCard` | `file, orderId` | Filename, size, license badge, Download button w/ expiry + error states |
| `OrderSummary` | `items, coupon?` | Line items, 90%-note irrelevant for buyers, total, mint "Secure checkout" note |
| `PaymentForm` | — | Stripe Elements wrapper (only if inline checkout chosen) |
| `AIAssetFinder` | `onResult?` | Textarea + PromptChips + "Ask AI" → `AIRecommendGrid` |
| `AIRecommendGrid` | `items, reasons` | ProductCard variant with "Why matched" chips |

## 4. Naming & File Conventions

- Files: `PascalCase.tsx`; one exported component per file; colocated subcomponents in the same folder.
- Props interfaces: `type ProductCardProps = { ... }` exported from the component file.
- Styling: Tailwind utility classes; shared combos extracted into `components/shared` or `lib/utils.ts` (`cn()`). No CSS Modules unless animation requires it.
- Icons: `lucide-react` only; size via `className`, `aria-hidden` when decorative.
- Images: `next/image`; product art in `/public/products` or remote CDN via `remotePatterns`.
- Client boundary: `"use client"` at the lowest level possible; pass serializable props only.

## 5. shadcn/ui Usage

- Init with `components.json` (RSC-aware, `@/*` alias, CSS variables).
- Customization: brand tokens mapped in `globals.css` (`--primary: 7057 68% 65%` etc.), radius `--radius: 0.75rem`.
- Allowed overrides: `Button` (violet gradient hover, `rounded-xl`), `Card` (`rounded-2xl border-border/70 shadow-sm`), `Badge`, `Skeleton` (shimmer in violet tint).
- Do not fork Radix behavior; extend via `asChild` composition.

## 6. Layout Components

- **`Navbar`**: sticky, `bg-background/80 backdrop-blur border-b`, height 64–72px; desktop links + `Demo Accounts` dropdown + auth actions; mobile → `Sheet` (slide from right) with grouped links and CTA.
- **`Footer`**: navy `bg-[#10152B]` light text, 3 link columns + brand blurb + socials + mint/violet accent divider, `© 2026 PixelMart`.
- **`DashboardShell`**: left sidebar (collapsible, role-aware nav groups), top bar (breadcrumb, search, avatar dropdown, theme toggle); mobile: bottom-safe drawer. Active route highlighted with violet `bg-primary/10 text-primary`.
- **`RoleGuard`**: wraps dashboard children; renders `<Skeleton>` while session resolves, redirects on mismatch.

## 7. Logo & Brand Asset Spec (implemented — provided artwork)

**Source:** `public/PixelMart Digital Marketplace Logo.png` — isometric 3D "P" cube in violet with
detached pixel squares and a mint accent pixel, glowing wordmark ("Pixel" + "Mart").

**Delivered assets (generated from the source):**
- `public/logo.png` — full lockup, navy "Pixel" + violet "Mart" (transparent) → light backgrounds
- `public/logo-dark.png` — full lockup, white "Pixel" + violet "Mart" → dark/navy backgrounds
- `public/logo-icon.png` — square icon crop (540×540, transparent) → mark + favicon/apple-touch-icon
- `components/brand/Logo.tsx` — `Logo` (`tone: "auto" | "light" | "dark"`, `markOnly`, `href`) and
  `LogoMark`, rendered with `next/image`; `auto` stacks light + dark variants via `dark:` classes

**Rules:** never stretch (preserve aspect), min width ~96px for full lockup, ≥24px clear space,
only approved pairs (navy/violet text on light, white/violet on navy), footer always uses `tone="dark"`.

## 8. Motion Guidelines

- Entrances: `opacity 0→1`, `y 16→0`, `duration 0.5s`, `ease [0.22,1,0.36,1]`, stagger 0.06s.
- Hover: cards `y:-6` + `shadow-lg`; buttons `scale 0.97` on tap; images `scale 1.05` inside `overflow-hidden rounded-2xl`.
- Skeletons: violet-tinted shimmer, not gray — keeps brand in loading states.
- Animate presence for: mobile menu, dialogs, toasts, tab content. No route-transition animation.
- All motion behind `useReducedMotion()`.

## 9. Accessibility Checklist (per component)

- [ ] Landmark/heading order correct (one `h1` per page)
- [ ] Color not the sole signal (badges have text/icon)
- [ ] Focus-visible ring in violet, never `outline-none` without replacement
- [ ] Touch targets ≥ 44px on mobile
- [ ] Images have meaningful `alt`; decorative `alt=""`
- [ ] Forms: `<label>`, inline error text + `aria-invalid`

## 10. Testing & Review Bar

- Story-like manual check at 360 / 768 / 1280 / 1440 px, light + dark.
- `npm run lint` && `tsc --noEmit` clean.
- New component documented with props table in this file's appendix when it's shared across ≥2 routes.
