import type { Metadata } from "next";
import { AdminProductsView } from "@/components/admin-products-view";

export const metadata: Metadata = {
  title: "Products | D smocks Admin",
  description:
    "Manage D smocks handloom catalog SKUs, pricing, inventory availability, and storefront status.",
};

export default function AdminProductsPage() {
  return <AdminProductsView />;
}
