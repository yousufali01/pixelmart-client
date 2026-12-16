"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

const SUBJECTS = ["General question", "Product issue", "Billing & orders", "Creator support"];

export function ContactForm() {
  const [state, setState] = React.useState<"idle" | "loading" | "done">("idle");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("loading");
    window.setTimeout(() => setState("done"), 800);
  };

  if (state === "done") {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-mint/40 bg-mint/5 px-6 py-14 text-center">
        <CheckCircle2 className="h-12 w-12 text-mint" />
        <h2 className="mt-4 font-display text-xl font-bold">Message sent!</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Thanks for reaching out — our team replies within one business day. (Demo form: nothing
          was actually sent.)
        </p>
        <button
          type="button"
          onClick={() => setState("idle")}
          className="mt-5 text-sm font-semibold text-primary hover:underline"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border/70 bg-card p-6 shadow-card sm:p-7">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-sm font-medium">Name</span>
          <input
            required
            name="name"
            autoComplete="name"
            placeholder="Your name"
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
            placeholder="you@example.com"
            className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Subject</span>
        <select
          name="subject"
          className="h-10 w-full cursor-pointer rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {SUBJECTS.map((subject) => (
            <option key={subject}>{subject}</option>
          ))}
        </select>
      </label>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Message</span>
        <textarea
          required
          name="message"
          rows={6}
          placeholder="Tell us how we can help…"
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
      </label>

      <button
        type="submit"
        disabled={state === "loading"}
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-[0_8px_20px_-8px_hsl(var(--primary)/0.7)] transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-60"
      >
        {state === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        Send message
      </button>
    </form>
  );
}
