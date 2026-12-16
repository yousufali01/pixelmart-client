"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

import { CATEGORIES } from "@/lib/data";

const STEPS_NOTE =
  "Applications are reviewed by admins within 24–48 hours. (Demo form — nothing is sent until auth + API land in Phase 3.)";

export function ApplicationForm() {
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("loading");
    window.setTimeout(() => setState("done"), 900);
  };

  if (state === "done") {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-mint/40 bg-mint/5 px-6 py-16 text-center">
        <CheckCircle2 className="h-14 w-14 text-mint" />
        <h3 className="mt-4 font-display text-2xl font-bold">Application received!</h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Our team reviews every store personally. You&apos;ll hear back at your email within
          24–48 hours — then you can upload your first product and start earning 90%.
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-6 text-sm font-semibold text-primary hover:underline"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-5 rounded-3xl border border-border/70 bg-card p-6 shadow-card sm:p-8"
    >
      <div>
        <h3 className="font-display text-xl font-bold">Store application</h3>
        <p className="mt-1 text-sm text-muted-foreground">{STEPS_NOTE}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Full name</span>
          <input
            required
            name="name"
            autoComplete="name"
            placeholder="Jane Doe"
            className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Email</span>
          <input
            required
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@studio.com"
            className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Store name</span>
          <input
            required
            name="store"
            placeholder="PixelForge Studio"
            className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Primary category</span>
          <select
            name="category"
            className="h-10 w-full cursor-pointer rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {CATEGORIES.map((category) => (
              <option key={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Portfolio / website</span>
        <input
          type="url"
          name="portfolio"
          placeholder="https://yourportfolio.com"
          className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">What will you sell?</span>
        <textarea
          required
          name="bio"
          rows={5}
          placeholder="Tell us about your products, experience, and why they're a great fit for PixelMart…"
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      <label className="flex items-start gap-2.5 text-sm text-muted-foreground">
        <input
          required
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-input accent-[hsl(var(--primary))]"
        />
        I agree to the{" "}
        <a href="/terms" className="font-medium text-primary hover:underline">
          Terms & Conditions
        </a>{" "}
        and confirm my products are my own work.
      </label>

      <button
        type="submit"
        disabled={state === "loading"}
        className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-7 text-sm font-medium text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.7)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60"
      >
        {state === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Submit application
      </button>
    </form>
  );
}
