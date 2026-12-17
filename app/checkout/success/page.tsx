import type { Metadata } from "next";

import { CheckoutSuccessClient } from "@/components/checkout/CheckoutSuccessClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout Success" };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; order_id?: string }>;
}) {
  const params = await searchParams;
  const orderId = params.orderId ?? params.order_id;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <CheckoutSuccessClient orderId={orderId} />
    </div>
  );
}
