import { LogoMark } from "@/components/brand/Logo";

/** Global loading page: shown while any route segment without its own loading UI renders. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[60vh] w-full max-w-7xl flex-col items-center justify-center gap-5 px-4 py-24 text-center sm:px-6"
    >
      <div className="relative">
        <span aria-hidden className="absolute inset-0 animate-ping rounded-2xl bg-primary/20" />
        <LogoMark className="relative h-16 w-16" />
      </div>
      <div className="flex items-center gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-bounce rounded-[3px] bg-primary"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
      <p className="text-sm font-medium text-muted-foreground">Loading PixelMart…</p>
    </div>
  );
}
