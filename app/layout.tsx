import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";

import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { CartProvider } from "@/components/cart/CartProvider";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { ToastProvider } from "@/providers/ToastProvider";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://pixelmartclient.vercel.app"),
  title: {
    default: "PixelMart — Premium Digital Products for Modern Builders",
    template: "%s | PixelMart",
  },
  description:
    "Discover verified UI kits, Next.js templates, 3D assets, and design systems crafted by independent creators on PixelMart.",
  icons: {
    icon: [{ url: "/logo-icon.png", type: "image/png", sizes: "540x540" }],
    apple: "/logo-icon.png",
  },
  openGraph: {
    siteName: "PixelMart",
    type: "website",
    images: ["/logo.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F7FB" },
    { media: "(prefers-color-scheme: dark)", color: "#10152B" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${sora.variable} min-h-screen font-sans`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <ToastProvider>
            <CartProvider>
              <div className="flex min-h-screen flex-col">
                <SiteChrome>
                  <Navbar />
                </SiteChrome>
                <main className="flex-1">{children}</main>
                <SiteChrome>
                  <Footer />
                </SiteChrome>
              </div>
            </CartProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
