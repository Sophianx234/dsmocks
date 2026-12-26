import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountView } from "@/components/account-view";

export const metadata: Metadata = {
  title: "My Account | D smocks",
  description: "Manage your D smocks orders, wishlist, and account settings.",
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
