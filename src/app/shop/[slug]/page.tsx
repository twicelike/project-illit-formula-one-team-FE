import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/sites/weverse/ProductDetailClient";

export const metadata: Metadata = {
  title: "Product Detail - IllitOne Shop",
  description: "View product variants, stock, and verified fan reviews on IllitOne Shop.",
};

export default async function ShopProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailClient slug={slug} />;
}
