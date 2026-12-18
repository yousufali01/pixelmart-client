"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2, Star } from "lucide-react";

import { apiRequest } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

export function ReviewForm({ productId }: { productId?: string }) {
  const [rating, setRating] = React.useState(5);
  const [hovered, setHovered] = React.useState(0);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setError(null);
    if (!productId) {
      setError("Product reference missing.");
      return;
    }
    if (body.trim().length < 10) {
      setError("Please write at least 10 characters in your review.");
      return;
    }
    setState("loading");
    try {
      await apiRequest(`/products/${encodeURIComponent(productId)}/reviews`, {
        method: "POST",
        body: JSON.stringify({
          rating,
          title: title.trim(),
          comment: body.trim(),
        }),
      });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit review.");
      setState("idle");
    }
  };

  if (state === "done") {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-mint/40 bg-mint/5 px-6 py-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-mint" />
        <h3 className="mt-3 font-display text-lg font-semibold">Thanks for your review!</h3>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Your verified-purchase review has been published. It may take a minute to appear in
          the list above.
        </p>
        <button
          type="button"
          onClick={() => {
            setState("idle");
            setTitle("");
            setBody("");
          }}
          className="mt-5 text-sm font-semibold text-primary hover:underline"
        >
          Write another
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-border/70 bg-card p-5 shadow-card"
    >
      <h3 className="font-display text-base font-semibold">Write a review</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Available to verified buyers of this product.
      </p>
      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-4 flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={rating === star}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => setRating(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              className={cn(
                "h-6 w-6",
                star <= (hovered || rating)
                  ? "fill-amber-400 text-amber-400"
                  : "fill-muted text-muted"
              )}
            />
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Review title"
          aria-label="Review title"
          required
          className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What did you like? How did you use it?"
          aria-label="Review body"
          required
          rows={4}
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={state === "loading" || !title.trim() || !body.trim()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60"
        >
          {state === "loading" && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit review
        </button>
      </div>
    </form>
  );
}
