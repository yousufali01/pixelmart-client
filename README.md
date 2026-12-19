# PixelMart Client

PixelMart is a multi-vendor digital product marketplace. Independent creators publish and sell UI kits, website templates, source-code packages, 3D assets, illustrations and other downloadable resources; buyers discover them, pay securely with Stripe and download their files instantly. Admins moderate sellers, products, orders, payments and reviews.

This repository is the Next.js frontend. The Express + MongoDB API lives in [`pixelmart-server`](https://github.com/yousufali01/pixelmart-server).

## Live URLs

- **Live site:** https://pixelmartclient.vercel.app
- **API server:** https://pixelmartserver-three.vercel.app
- **Client repository:** https://github.com/yousufali01/pixelmart-client
- **Server repository:** https://github.com/yousufali01/pixelmart-server

## Key Features

- **Authentication:** Better Auth email/password registration (name, email, profile photo URL, password) and Google sign-in. New accounts are Buyers by default. Sessions persist across reloads, and guests are sent back to the page they wanted after signing in.
- **Role-based access:** Buyer, Seller and Admin. Private routes are guarded on the server; the Express API checks the session, role and resource ownership on every protected request.
- **Home page:** hero search, 6 featured products, trending products, featured creators, why-PixelMart section, real customer reviews, category grid, AI Asset Finder and Become a Seller section. Framer Motion entrance and hover animations.
- **Explore and categories:** server-side search (name, description, tags), filters (category, price range, rating, file type), sorting (price low/high, newest, best-selling) and pagination, all synced to the URL so refresh, sharing and back/forward work.
- **Product details:** gallery, price and discount, seller with a public profile page, rating and verified-purchase reviews, file type and size, tags, last-updated date, Buy Now / Add to Cart.
- **Cart and Stripe checkout:** order summary (subtotal, discount, total), a Stripe Checkout session created and verified by the backend, and Payment Success, Failed and Cancelled pages that read the verified order state.
- **Secure downloads:** purchased files are stored privately and served through short-lived signed download links.
- **AI Asset Finder:** describe a project and the backend recommends real, approved PixelMart products using an AI model (Gemini), with loading, empty, fallback and error states.
- **Buyer dashboard** (`/dashboard/buyer`): purchases, downloads, reviews (create, edit, delete) and profile.
- **Seller dashboard** (`/dashboard/seller`): overview statistics and monthly charts, Add Product (`/dashboard/seller/products/add`), My Products, Sales, Earnings (10% platform commission), Reviews and Seller Profile.
- **Admin dashboard** (`/dashboard/admin`): overview statistics and charts, Users (role change, block/unblock), Seller Applications, Products (approve, reject with reason, archive, delete), Orders, Payments and Review moderation.
- **Pages:** Home, Explore, Categories, Product Details, Seller Profile, Become a Seller, About, Contact, Login, Register, Privacy Policy, Terms & Conditions, Profile, Checkout, Payment Success/Failed/Cancelled, Unauthorized, Not Found, plus loading and error pages.
- **Responsive UI:** mobile, tablet and desktop layouts with light and dark themes.

## npm Packages

| Package | Purpose |
| --- | --- |
| `next`, `react`, `react-dom` | Next.js 15 App Router framework |
| `better-auth` | Authentication client (email/password and Google) |
| `framer-motion` | Section and hover animations |
| `tailwindcss`, `tailwindcss-animate`, `postcss`, `autoprefixer` | Styling |
| `@radix-ui/react-avatar`, `-dialog`, `-dropdown-menu`, `-label`, `-separator`, `-slot` | Accessible UI primitives (shadcn/ui style components) |
| `class-variance-authority`, `clsx`, `tailwind-merge` | Component variants and class merging |
| `lucide-react` | Icons |
| `next-themes` | Light/dark theme |
| `server-only` | Keeps server data helpers out of client bundles |
| `typescript`, `@types/*` | Type checking |

## Environment Variables

Copy `.env.example` to `.env` and fill in the values. Never commit `.env` files; they are git-ignored.

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of `pixelmart-server` (public; API calls are proxied through this app) |
| `NEXT_PUBLIC_APP_URL` | Public URL of this app |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `true` to show Google sign-in |
| `BETTER_AUTH_SECRET` | Better Auth secret (server-only, keep private) |
| `BETTER_AUTH_URL` | Browser-facing app origin used by Better Auth |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials (also set on the server; keep private) |

Only `NEXT_PUBLIC_*` values reach the browser. Database, Stripe, storage and AI keys live only on the server.

## Local Development

```bash
cp .env.example .env
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

## Vercel Deployment

1. Import `pixelmart-client` into Vercel.
2. Set the environment variables above in Vercel Project Settings (production values: `BETTER_AUTH_URL=https://pixelmartclient.vercel.app`, `NEXT_PUBLIC_API_URL=https://pixelmartserver-three.vercel.app`, `NEXT_PUBLIC_APP_URL=https://pixelmartclient.vercel.app`).
3. Make sure `pixelmart-server` lists `https://pixelmartclient.vercel.app` in `CLIENT_ORIGIN`, and that Google Cloud Console has `https://pixelmartclient.vercel.app/api/auth/callback/google` as an authorized redirect URI.
