import type { Metadata } from "next";
import { AdminOrdersView } from "@/components/admin-orders-view";

export const metadata: Metadata = {
  title: "Orders | D smocks Admin",
  description:
    "Manage D smocks customer orders, returns, Paystack settlements, and MapTiler-pinned delivery locations.",
};

export default function AdminOrdersPage() {
  return <AdminOrdersView />;
}
