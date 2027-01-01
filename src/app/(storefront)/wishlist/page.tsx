import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "View your saved D smocks pieces and move them to your bag.",
  robots: NOINDEX_ROBOTS,
};

export default function WishlistPage() {
  return <WishlistView />;
}
