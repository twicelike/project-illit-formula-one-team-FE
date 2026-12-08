import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutPageClient } from "@/components/sites/weverse/CheckoutPageClient";

export const metadata: Metadata = {
  title: "Checkout - IllitOne Shop",
  description: "Complete your IllitOne Shop order with Jelly Wallet, Sandbox Card, or COD.",
};

export default function ShopCheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <CheckoutPageClient />
    </Suspense>
  );
}
