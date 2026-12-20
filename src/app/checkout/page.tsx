import type { Metadata } from "next";
import { CheckoutView } from "@/components/checkout-view";

export const metadata: Metadata = {
  title: "Checkout | D smocks",
  description: "Complete your D smocks order securely via Paystack.",
};

export default function CheckoutPage() {
  return <CheckoutView />;
}
