import type { Metadata } from "next";
import { ProfilePageClient } from "@/components/sites/weverse/ProfilePageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile & Settings - IllitOne",
  description:
    "Manage your IllitOne profile, artist studio settings, following feed, and sent fan letters.",
};

export default function ProfilePage() {
  return <ProfilePageClient />;
}
