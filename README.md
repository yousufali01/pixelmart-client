# PixelMart Client

Curated multi-vendor digital product marketplace built with Next.js 15 (App Router), TypeScript, Tailwind CSS, Better Auth, and Stripe Checkout.

## Tech Stack
- **Framework**: Next.js 15 (App Router, Server Components)
- **Auth**: Better Auth (`better-auth/react` + server session verification)
- **Styling**: Tailwind CSS, Radix UI primitives, Framer Motion
- **Backend**: `pixelmart-server` (`/api/v1/*`, `/api/auth/*`)

## Local Development

1. Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies & run dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Run checks:
   ```bash
   npm run typecheck
   npm run build
   ```

## Vercel Deployment

1. Import `pixelmart-client` into Vercel.
2. Set the following Environment Variables in Vercel Project Settings:
   - `BETTER_AUTH_SECRET`
   - `BETTER_AUTH_URL=https://pixelmartclient.vercel.app`
   - `NEXT_PUBLIC_API_URL=https://pixelmartserver-three.vercel.app`
   - `NEXT_PUBLIC_APP_URL=https://pixelmartclient.vercel.app`
   - `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (also set on `pixelmart-server`)
3. Ensure `pixelmart-server` includes `https://pixelmartclient.vercel.app` in `CLIENT_ORIGIN` and Google Cloud Console includes the `/api/auth/callback/google` redirect URIs.
