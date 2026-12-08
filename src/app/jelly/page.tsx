import type { Metadata } from "next";
import { JellyPageClient } from "@/components/sites/weverse/JellyPageClient";

export const metadata: Metadata = {
  title: "Jelly Shop - IllitOne",
  description: "Recharge IllitOne Jelly for IllitOne DM and fan perks.",
};

export default function JellyPage() {
  return <JellyPageClient />;
}
