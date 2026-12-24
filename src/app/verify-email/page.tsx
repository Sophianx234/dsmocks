import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyEmailView } from "@/components/verify-email-view";

export const metadata: Metadata = {
  title: "Verify Email | D smocks",
  description: "Confirm your email address to activate your D smocks account.",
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
