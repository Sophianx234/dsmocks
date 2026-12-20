import type { Metadata } from "next";
import { ShopCatalog } from "@/components/shop-catalog";

export const metadata: Metadata = {
  title: "Shop | D smocks",
  description:
    "Browse authentic handwoven smocks, strip-weave dresses, bags, and accessories.",
};

export default function ShopPage() {
  return (
    <main className="flex flex-1 flex-col">
      <ShopCatalog />
    </main>
  );
}
