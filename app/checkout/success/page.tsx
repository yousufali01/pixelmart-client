import type { Metadata } from "next";

import { CheckoutSuccessClient } from "@/components/checkout/CheckoutSuccessClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout Status" };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  // Stripe appends ?session_id={CHECKOUT_SESSION_ID}. It only identifies which
  // checkout to look up; the payment status itself comes from the backend.
  const { session_id: raw } = await searchParams;
  const sessionId = typeof raw === "string" && /^cs_[A-Za-z0-9_]{6,255}$/.test(raw) ? raw : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <CheckoutSuccessClient sessionId={sessionId} />
    </div>
  );
}
