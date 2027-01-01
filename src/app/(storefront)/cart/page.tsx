import type { Metadata } from "next";
import { CartView } from "@/components/cart-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Your Bag",
  description: "Review your selected handwoven D smocks garments and checkout.",
  robots: NOINDEX_ROBOTS,
};

export default function CartPage() {
  return (
    <main className="flex flex-1 flex-col">
      <CartView />
    </main>
  );
}
