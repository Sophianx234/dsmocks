import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist | D smocks",
  description: "View your saved D smocks pieces and move them to your bag.",
};

export default function WishlistPage() {
  return <WishlistView />;
}
