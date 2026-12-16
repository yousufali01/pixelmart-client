import type { Metadata } from "next";
import { Clock3, Mail, MapPin, MessageSquare } from "lucide-react";

import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the PixelMart team — product questions, billing, and creator support.",
};

const CHANNELS = [
  {
    icon: Mail,
    title: "Email support",
    value: "support@pixelmart.dev",
    note: "Replies within 1 business day",
  },
  {
    icon: MessageSquare,
    title: "Creator desk",
    value: "creators@pixelmart.dev",
    note: "Store setup, payouts & uploads",
  },
  {
    icon: Clock3,
    title: "Support hours",
    value: "Sun – Thu, 9:00 – 18:00",
    note: "GMT+6 (Dhaka)",
  },
  {
    icon: MapPin,
    title: "Office",
    value: "Dhaka, Bangladesh",
    note: "Remote-first team",
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Contact
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Talk to a real human
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Product questions, order issues, or creator support — drop us a message and we&apos;ll
          get back within one business day.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.2fr]">
        {/* Channels */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {CHANNELS.map(({ icon: Icon, title, value, note }) => (
            <div
              key={title}
              className="flex items-start gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-card"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {title}
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold">{value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
              </div>
            </div>
          ))}

          <div className="rounded-2xl border border-border/70 bg-navy p-5 text-white">
            <p className="font-display text-sm font-semibold">Quick answers</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/70">
              Order or download issue? Include your order ID and we&apos;ll resend signed links
              immediately. Refunds are handled within 14 days of purchase.
            </p>
          </div>
        </div>

        {/* Form */}
        <ContactForm />
      </div>
    </div>
  );
}
