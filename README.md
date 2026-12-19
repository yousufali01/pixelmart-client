<div align="center">

<img src="public/logo.png" alt="PixelMart" height="64" />

### Premium digital products from independent creators

PixelMart is a full-stack, multi-vendor marketplace for UI kits, Next.js templates, design systems, 3D icons, fonts and other downloadable assets. Buyers discover and pay for products securely, sellers manage their own storefronts, and admins moderate the whole platform.

[![Live Demo](https://img.shields.io/badge/Live_Demo-pixelmartclient.vercel.app-7057FF?style=for-the-badge&logo=vercel&logoColor=white)](https://pixelmartclient.vercel.app)
[![Backend Repo](https://img.shields.io/badge/Backend-pixelmart--server-10152B?style=for-the-badge&logo=github&logoColor=white)](https://github.com/yousufali01/pixelmart-server)

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better_Auth-111827?style=flat-square)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=flat-square&logo=framer&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe_Checkout-635BFF?style=flat-square&logo=stripe&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on_Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

<br />

<img src="docs/screenshots/home.jpg" alt="PixelMart home page" width="100%" />

</div>

---

## ✨ Features

- **Responsive UI**: mobile, tablet and desktop layouts, a light/dark theme and Framer Motion animations.
- **Dynamic MongoDB catalogue**: every product, category, seller, rating and review comes from the Express API. There is no hard-coded product data.
- **Search, filters and sorting**:
  - Search by name, description or tags.
  - Filter by category, price range, rating and file type.
  - Sort by newest, price or best-selling.
  - Pagination runs on the server, and all of it lives in the URL, so results survive refresh, sharing and back/forward.
- **Product details**: image gallery, regular and discount price, seller profile link, file type and size, tags, last update, and verified-purchase reviews.
- **Shopping cart**: a slide-over cart with quantity controls, stock-aware limits, and a subtotal. The cart stays in sync with live product data at checkout.
- **Authentication**: email/password registration and sign-in with Better Auth, Google Sign-In, persistent sessions, and a redirect back to the page you came from after login.
- **Stripe Checkout**: an order summary before payment, then a Stripe session created and verified by the backend. Payment Success, Failed and Cancelled pages show the verified order state.
- **Role-based dashboards**: separate Buyer, Seller and Admin dashboards, guarded by role on both the Next.js server and the API.
  - **Buyer**: purchases, secure downloads, reviews and profile.
  - **Seller**: sales and earnings charts, product upload, sales, reviews and store profile.
  - **Admin**: platform statistics, users, seller applications, product moderation, orders, payments and reviews.
- **AI Asset Finder**: describe a project in plain words and get recommendations of approved products from the backend's AI service.

## 📸 Screenshots

| Product listing | Product details |
| :---: | :---: |
| <img src="docs/screenshots/explore.jpg" alt="Explore page with filters, sorting and product grid" /> | <img src="docs/screenshots/product-details.jpg" alt="Product details page with gallery and purchase card" /> |
| **Cart sidebar** | **Home** |
| <img src="docs/screenshots/cart-sidebar.jpg" alt="Slide-over cart with quantity controls and subtotal" /> | <img src="docs/screenshots/home.jpg" alt="Home page hero with search" /> |

> All screenshots are from the live site.

## 🧰 Tech Stack

| Area | Packages |
| --- | --- |
| Framework | `next` 15 (App Router), `react` 19, `react-dom` 19 |
| Language | `typescript` 5 |
| Styling | `tailwindcss` 3, `tailwindcss-animate`, `postcss`, `autoprefixer`, `next-themes` |
| UI primitives | `@radix-ui/react-*` (avatar, dialog, dropdown-menu, label, separator, slot), `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` |
| Animation | `framer-motion` |
| Authentication | `better-auth` |
| Server boundaries | `server-only` |

Payments (Stripe), MongoDB, file storage and AI run in the [backend](https://github.com/yousufali01/pixelmart-server). The frontend never holds their keys.

## 🗂️ Project Structure

```text
pixelmart-client/
├── app/                    # App Router routes
│   ├── page.tsx            # Home
│   ├── explore/            # Catalogue with search, filters, sort, pagination
│   ├── categories/         # Category index and /categories/[slug]
│   ├── product/[slug]/     # Product details
│   ├── sellers/[id]/       # Public seller profile
│   ├── checkout/           # Checkout, success, failed, cancel
│   ├── dashboard/          # buyer/, seller/, admin/ (+ section routes)
│   ├── login/ register/    # Authentication
│   ├── loading.tsx         # Global loading page
│   ├── error.tsx           # Global error page
│   └── not-found.tsx       # 404 page
├── components/
│   ├── home/ explore/ product/ cart/ checkout/
│   ├── dashboard/          # Dashboard clients, tables, charts, forms
│   ├── auth/ layout/ seller/ shared/
│   └── ui/                 # shadcn-style primitives
├── lib/
│   ├── api.ts              # Server-side catalogue fetching (cached)
│   ├── dashboard-api.ts    # Browser API client for authenticated calls
│   ├── auth-client.ts      # Better Auth client
│   ├── auth-server.ts      # Session and role guards for server components
│   ├── cart.ts checkout.ts explore-query.ts product-normalize.ts types.ts
├── providers/              # Theme and toast providers
├── middleware.ts           # Redirects guests away from private routes
└── next.config.ts          # API proxy rewrites
```

## 🚀 Getting Started

**Prerequisites:** Node.js 18.18+ and a running [`pixelmart-server`](https://github.com/yousufali01/pixelmart-server) (local or deployed).

```bash
git clone https://github.com/yousufali01/pixelmart-client.git
cd pixelmart-client
npm install
cp .env.example .env      # then fill in the values below
npm run dev               # http://localhost:3000
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of `pixelmart-server` |
| `NEXT_PUBLIC_APP_URL` | Public URL of this app |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `true` to show Google Sign-In |
| `BETTER_AUTH_URL` | Browser-facing origin used by Better Auth |
| `BETTER_AUTH_SECRET` | Better Auth secret. Keep it private. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth credentials, also set on the server. Keep them private. |

Only `NEXT_PUBLIC_*` values reach the browser. `.env` files are git-ignored.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |

## 🔌 Frontend–Backend Integration

```text
Browser ──► Next.js (Vercel) ──rewrites──► Express API (pixelmart-server) ──► MongoDB · Stripe · Storage · AI
```

- **Same-origin proxy**: `next.config.ts` rewrites `/api/auth/*`, `/api/v1/*` and `/download/:token` to `NEXT_PUBLIC_API_URL`. Better Auth cookies therefore stay first-party, and the browser never makes cross-origin API calls.
- **Server-rendered catalogue**: Home, Explore, category, product and seller pages fetch from the API in server components (`lib/api.ts`), cached for 60 seconds.
- **Authenticated calls**: dashboards, cart sync, checkout and reviews use `lib/dashboard-api.ts`, which sends the session cookie and turns API errors into readable messages.
- **Access control**: `middleware.ts` sends guests from private routes to the login page. Server components check the user's role with `lib/auth-server.ts`, and the Express API checks the session, role and resource ownership again on every request.
- **Payments**: the client asks the API to create a Stripe Checkout session and redirects to Stripe. Success and cancel pages read the order status from the API, never from the URL.

## 🔗 Links

- **Live site:** https://pixelmartclient.vercel.app
- **Backend repository:** https://github.com/yousufali01/pixelmart-server
- **Author:** [@yousufali01](https://github.com/yousufali01)
