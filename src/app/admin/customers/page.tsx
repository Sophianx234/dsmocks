import type { Metadata } from "next";
import { AdminCustomersView } from "@/components/admin-customers-view";

export const metadata: Metadata = {
  title: "Customers | D smocks Admin",
  description:
    "Manage D smocks global patron directory, regional segments, order history, and lifetime spend.",
};

export default function AdminCustomersPage() {
  return <AdminCustomersView />;
}
