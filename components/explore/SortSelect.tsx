"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownUp } from "lucide-react";

import { SORT_LABELS } from "@/lib/explore-query";
import { cn } from "@/lib/utils";
import type { SortKey } from "@/lib/types";

const OPTIONS: SortKey[] = ["relevance", "newest", "price-asc", "price-desc", "best-selling", "rating"];
const ALIASES: Record<string, SortKey> = { popular: "best-selling", "price-low": "price-asc", "price-high": "price-desc" };

export function SortSelect({ className }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const sortParam = searchParams.get("sort")?.toLowerCase() ?? "";
  // Unknown or legacy values (e.g. "featured") fall back to the default order.
  const aliased = ALIASES[sortParam] ?? sortParam;
  const current: SortKey = OPTIONS.find((option) => option === aliased) ?? "relevance";

  const onChange = (value: string) => {
    // Keeps search and every filter; a new order starts again on page 1.
    const params = new URLSearchParams(searchParams.toString());
    if (value === "relevance") params.delete("sort");
    else params.set("sort", value);
    params.delete("page");
    router.push(`${pathname}${params.size ? `?${params}` : ""}`, { scroll: false });
  };

  return (
    <label
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-xl border border-input bg-background px-3 text-sm shadow-sm",
        className
      )}
    >
      <ArrowDownUp className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="sr-only">Sort products</span>
      <select
        value={current}
        onChange={(e) => onChange(e.target.value)}
        className="cursor-pointer bg-transparent pr-1 outline-none"
      >
        {OPTIONS.map((option) => (
          <option key={option} value={option}>
            {SORT_LABELS[option]}
          </option>
        ))}
      </select>
    </label>
  );
}
