import { cn } from "@/lib/utils";

type Tone = "violet" | "navy" | "mint";

const TONES: Record<Tone, string> = {
  violet: "bg-primary/10 text-primary",
  navy: "bg-navy/10 text-navy dark:bg-white/10 dark:text-foreground",
  mint: "bg-mint/15 text-[hsl(var(--mint-strong))] dark:text-mint",
};

interface AvatarProps {
  initials: string;
  tone?: Tone;
  className?: string;
}

export function Avatar({ initials, tone = "violet", className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display text-xs font-bold tracking-wide",
        TONES[tone],
        className ?? "h-9 w-9"
      )}
    >
      {initials}
    </span>
  );
}
