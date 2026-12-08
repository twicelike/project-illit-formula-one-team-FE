import type { Metadata } from "next";
import { OrderDetailClient } from "@/components/sites/weverse/OrderDetailClient";

export const metadata: Metadata = {
  title: "Order Detail - IllitOne Shop",
  description: "Track your IllitOne Shop order status, shipment, and submit verified reviews.",
};

export default async function ShopOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailClient orderId={Number(id)} />;
}
