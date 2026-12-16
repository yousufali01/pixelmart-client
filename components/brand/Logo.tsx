import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Pixel mark: geometric "Pixel P" built on a 6px pixel grid.
 * Violet tile + white P + detached mint pixel (the "asset" leaving the P).
 * Renders inline so it inherits sizing via className (currentColor not used — brand colors are fixed).
 */
export function LogoMark({ className, tile = true }: { className?: string; tile?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("h-9 w-9", className)}
      role="img"
      aria-label="PixelMart"
    >
      {tile ? (
        <rect width="48" height="48" rx="11" fill="#7057FF" />
      ) : (
        <rect x="4" y="4" width="40" height="40" rx="9" fill="#7057FF" fillOpacity="0.1" />
      )}
      <rect x="12" y="9" width="6" height="30" fill="#FFFFFF" />
      <rect x="18" y="9" width="18" height="6" fill="#FFFFFF" />
      <rect x="30" y="9" width="6" height="18" fill="#FFFFFF" />
      <rect x="18" y="21" width="12" height="6" fill="#FFFFFF" />
      <rect x="30" y="33" width="6" height="6" fill="#18B88A" />
    </svg>
  );
}

interface LogoProps {
  className?: string;
  markClassName?: string;
  /** Hide wordmark, show only the mark */
  markOnly?: boolean;
  /** Render without link (e.g. in footer big lockup) */
  href?: string;
}

/**
 * Full lockup: mark + "PixelMart" wordmark.
 * "Pixel" in navy, "Mart" in violet — automatic contrast in dark mode via tokens.
 */
export function Logo({ className, markClassName, markOnly = false, href = "/" }: LogoProps) {
  const lockup = (
    <span className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark className={cn("h-9 w-9 transition-transform duration-300 group-hover:-translate-y-0.5", markClassName)} />
      {!markOnly && (
        <span className="font-display text-xl font-bold tracking-tight text-foreground sm:text-[1.375rem]">
          Pixel
          <span className="text-primary">Mart</span>
        </span>
      )}
    </span>
  );

  if (!href) return lockup;

  return (
    <Link href={href} aria-label="PixelMart home" className="focus-visible:rounded-lg">
      {lockup}
    </Link>
  );
}
