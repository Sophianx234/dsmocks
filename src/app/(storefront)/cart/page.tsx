import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = {
  title: "Your Bag | D smocks",
  description: "Review your selected handwoven D smocks garments and checkout.",
};

export default function CartPage() {
  return (
    <main className="flex flex-1 flex-col">
      <CartView />
    </main>
  );
}
