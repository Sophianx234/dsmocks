import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentSuccessView } from "@/components/payment-success-view";

export const metadata: Metadata = {
  title: "Payment Successful | D smocks",
  description:
    "Your Paystack payment is confirmed. View your D smocks order number, handwoven items, payment receipt, and pinned delivery details.",
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface font-mono text-[13px] text-muted-foreground">
          Loading your D smocks order receipt...
        </div>
      }
    >
      <PaymentSuccessView />
    </Suspense>
  );
}
