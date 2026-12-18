import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * PixelMart brand assets (provided design "PixelMart Digital Marketplace Logo.png"):
 * - /logo.png       full lockup, navy "Pixel" + violet "Mart"  → light backgrounds
 * - /logo-dark.png  full lockup, white "Pixel" + violet "Mart" → dark/navy backgrounds
 * - /logo-icon.png  isometric pixel-P mark (transparent)       → mark / favicon
 */

type Tone = "auto" | "light" | "dark";

const LOCKUP = { width: 2048, height: 768 } as const;

interface LogoMarkProps {
  className?: string;
}

/** Standalone mark. Same transparent PNG works on both themes. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <Image
      src="/logo-icon.png"
      alt="PixelMart"
      width={540}
      height={540}
      className={cn("h-11 w-11 object-contain", className)}
    />
  );
}

interface LogoProps {
  className?: string;
  markClassName?: string;
  /** Show only the mark */
  markOnly?: boolean;
  /** Wrap in a link (default "/"); pass null to render plain */
  href?: string | null;
  /**
   * Which lockup to use:
   * - "auto": light by default, dark variant in dark mode (default)
   * - "light": force navy-text lockup (light surfaces)
   * - "dark":  force white-text lockup (navy surfaces, e.g. footer)
   */
  tone?: Tone;
  priority?: boolean;
}

function LockupImage({ variant, priority }: { variant: "light" | "dark"; priority?: boolean }) {
  return (
    <Image
      src={variant === "light" ? "/logo.png" : "/logo-dark.png"}
      alt="PixelMart"
      {...LOCKUP}
      priority={priority}
      className={cn(
        "h-10 w-auto object-contain sm:h-11",
        variant === "light" ? "dark:hidden" : "hidden dark:block"
      )}
    />
  );
}

export function Logo({
  className,
  markClassName,
  markOnly = false,
  href = "/",
  tone = "auto",
  priority = false,
}: LogoProps) {
  const content = markOnly ? (
    <LogoMark className={cn("h-11 w-11 transition-transform duration-300", markClassName)} />
  ) : tone === "auto" ? (
    <span className="inline-flex items-center">
      <LockupImage variant="light" priority={priority} />
      <LockupImage variant="dark" priority={priority} />
    </span>
  ) : (
    <Image
      src={tone === "light" ? "/logo.png" : "/logo-dark.png"}
      alt="PixelMart"
      {...LOCKUP}
      priority={priority}
      className="h-10 w-auto object-contain sm:h-11"
    />
  );

  const wrapper = (
    <span
      className={cn(
        "inline-flex items-center transition-opacity duration-200 hover:opacity-90",
        className
      )}
    >
      {content}
    </span>
  );

  if (href === null) return wrapper;

  return (
    <Link href={href} aria-label="PixelMart home" className="focus-visible:rounded-lg">
      {wrapper}
    </Link>
  );
}
