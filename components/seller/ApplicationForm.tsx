"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { apiRequest, extractArray } from "@/lib/dashboard-api";

const STEPS_NOTE =
  "Applications are reviewed by admins within 24–48 hours. Sign in to submit your creator store application.";

export function ApplicationForm() {
  const { data: session, isPending } = useSession();
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [existingStatus, setExistingStatus] = React.useState<string | null>(null);
  const [categories, setCategories] = React.useState<{ slug: string; name: string }[] | null>(null);
  const [categoriesFailed, setCategoriesFailed] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    apiRequest<unknown>("/categories")
      .then((res) => {
        if (!active) return;
        const list = extractArray<Record<string, unknown>>(res.data)
          .map((c) => ({ slug: String(c.slug ?? ""), name: String(c.name ?? "") }))
          .filter((c) => c.slug && c.name);
        setCategories(list);
      })
      .catch(() => {
        if (active) {
          setCategories([]);
          setCategoriesFailed(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!session?.user) return;
    apiRequest<{ status?: string } | null>("/seller-applications/me")
      .then((res) => {
        if (res.data?.status) setExistingStatus(res.data.status);
      })
      .catch(() => {});
  }, [session?.user]);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const shopName = String(fd.get("store") || "").trim();
    const category = String(fd.get("category") || "").trim();
    const portfolio = String(fd.get("portfolio") || "").trim();
    const bio = String(fd.get("bio") || "").trim();

    if (shopName.length < 3) {
      setError("Store name must be at least 3 characters.");
      return;
    }
    if (bio.length < 20) {
      setError("Please describe what you will sell (at least 20 characters).");
      return;
    }

    setState("loading");
    try {
      await apiRequest("/seller-applications", {
        method: "POST",
        body: JSON.stringify({
          shopName,
          category,
          bio,
          portfolioUrls: portfolio ? [portfolio] : [],
        }),
      });
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit application.");
      setState("idle");
    }
  };

  if (!isPending && !session?.user) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-border/70 bg-card px-6 py-14 text-center shadow-card">
        <h3 className="font-display text-2xl font-bold">Sign in to apply as a Seller</h3>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          You need a PixelMart account to submit a store application and track your approval status.
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild size="lg">
            <Link href="/login?redirect=/become-seller">Sign In to Apply</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/register?redirect=/become-seller">Create Account</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (existingStatus && existingStatus !== "rejected" && state !== "done") {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-primary/30 bg-primary/5 px-6 py-14 text-center">
        <CheckCircle2 className="h-12 w-12 text-primary" />
        <h3 className="mt-4 font-display text-2xl font-bold capitalize">
          Application {existingStatus}
        </h3>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Your seller application status is currently <strong>{existingStatus}</strong>.
        </p>
        <Button asChild className="mt-6">
          <Link href={existingStatus === "approved" ? "/dashboard/seller" : "/dashboard/buyer"}>
            Go to Dashboard
          </Link>
        </Button>
      </div>
    );
  }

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
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
            required
            disabled={!categories || categories.length === 0}
            className="h-10 w-full cursor-pointer rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
          >
            {!categories && <option value="">Loading categories…</option>}
            {categories?.length === 0 && <option value="">No categories available</option>}
            {categories?.map((category) => (
              <option key={category.slug} value={category.name}>
                {category.name}
              </option>
            ))}
          </select>
          {categoriesFailed && (
            <span role="alert" className="block text-xs text-destructive">
              Categories couldn&apos;t be loaded. Refresh the page to try again.
            </span>
          )}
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
