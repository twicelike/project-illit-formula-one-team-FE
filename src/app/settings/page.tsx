import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsPageClient } from "@/components/sites/weverse/SettingsPageClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account Settings - IllitOne",
  description:
    "Manage your IllitOne profile, email, password, two-factor authentication, notification preferences, communities, and cookie settings.",
};

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f8fa] text-[14px] font-semibold text-[#666666]">
          Loading settings...
        </div>
      }
    >
      <SettingsPageClient />
    </Suspense>
  );
}
