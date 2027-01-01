import type { Metadata } from "next";
import { CustomerOrdersView } from "@/components/customer-orders-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "My Orders",
  description:
    "Track your placed D smocks orders from weaving & picking through dispatch and delivery.",
  robots: NOINDEX_ROBOTS,
};

export default function OrdersPage() {
  return <CustomerOrdersView />;
}
