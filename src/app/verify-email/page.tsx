import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailView } from "@/components/verify-email-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Verify Email",
  description: "Confirm your email address to activate your D smocks account.",
  robots: NOINDEX_ROBOTS,
};

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background font-mono text-[13px] text-muted-foreground">
          Checking verification link...
        </div>
      }
    >
      <VerifyEmailView />
    </Suspense>
  );
}
