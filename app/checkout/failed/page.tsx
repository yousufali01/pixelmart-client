import type { Metadata } from "next";

import { CheckoutCancelClient } from "@/components/checkout/CheckoutCancelClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment Failed" };

export default async function PaymentFailedPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id: raw } = await searchParams;
  const orderId = typeof raw === "string" && /^[a-f0-9]{24}$/i.test(raw) ? raw : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <CheckoutCancelClient orderId={orderId} variant="failed" />
    </div>
  );
}
