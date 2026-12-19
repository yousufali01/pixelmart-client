import Link from "next/link";
import { Github, Mail, MapPin } from "lucide-react";

import { Logo } from "@/components/brand/Logo";
import { Separator } from "@/components/ui/separator";

const COLUMNS = [
  {
    title: "Marketplace",
    links: [
      { href: "/explore", label: "Explore Products" },
      { href: "/become-seller", label: "Become a Seller" },
      { href: "/about", label: "About Us" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/terms", label: "Terms & Conditions" },
    ],
  },
];

/** The current X (formerly Twitter) logo; lucide only ships the old bird. */
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-navy text-white">
      {/* subtle brand glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-primary/25 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-14 sm:px-6 lg:pt-16">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Logo href={null} tone="dark" className="[&_img]:h-12" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Curated multi-vendor digital marketplace for UI kits, templates,
              code assets, and creative resources.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {[
                { href: "https://github.com/yousufali01/pixelmart-client", label: "PixelMart on GitHub", icon: Github },
                // TODO: replace with the project's own X profile URL.
                { href: "https://x.com", label: "PixelMart on X", icon: XLogo },
              ].map(({ href, label, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-white/70 transition-all hover:border-primary/60 hover:bg-primary/15 hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/60 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Contact */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Contact
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-mint" />
                <a
                  href="mailto:support@pixelmart.dev"
                  className="transition-colors hover:text-white"
                >
                  support@pixelmart.dev
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-mint" />
                Road-9/A, House-37, Sector-5, Uttara, Dhaka, Bangladesh
              </li>
            </ul>
          </div>
        </div>

        <Separator className="mt-12 bg-white/10" />

        <div className="flex flex-col items-center justify-between gap-3 pt-6 text-sm text-white/50 sm:flex-row">
          <p>© 2026 PixelMart. All rights reserved.</p>
          <p className="flex items-center gap-2">
            Made with
            <span
              className="inline-block h-2 w-2 rounded-sm bg-mint"
              aria-hidden
            />
            for digital creators
          </p>
        </div>
      </div>
    </footer>
  );
}
