import type { Metadata } from "next";
import { CustomerOrdersView } from "@/components/customer-orders-view";

export const metadata: Metadata = {
  title: "My Orders | D smocks",
  description:
    "Track your placed D smocks orders from weaving & picking through dispatch and delivery.",
};

export default function OrdersPage() {
  return <CustomerOrdersView />;
}
