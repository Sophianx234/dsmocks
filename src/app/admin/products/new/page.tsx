import type { Metadata } from "next";
import { AdminNewProductView } from "@/components/admin-new-product-view";

export const metadata: Metadata = {
  title: "Add New Product | D smocks Admin",
  description:
    "Create and publish a new handwoven D smocks garment, configure rich-text craftsmanship descriptions, visibility schedules, SEO metadata, and studio photography.",
};

export default function AdminNewProductPage() {
  return <AdminNewProductView />;
}
