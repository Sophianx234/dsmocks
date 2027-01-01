import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/account-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your D smocks orders, wishlist, and account settings.",
  robots: NOINDEX_ROBOTS,
};

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center py-24 font-mono text-[13px] text-muted-foreground">
          Loading account...
        </div>
      }
    >
      <AccountView />
    </Suspense>
  );
}
