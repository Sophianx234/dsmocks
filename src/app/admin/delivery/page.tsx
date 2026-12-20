import type { Metadata } from "next";
import { AdminDeliveryView } from "@/components/admin-delivery-view";

export const metadata: Metadata = {
  title: "Delivery & Shipping | D smocks Admin",
  description:
    "Configure D smocks free delivery thresholds, showroom pickup, Ghanaian and international delivery zones, and courier contacts.",
};

export default function AdminDeliveryPage() {
  return <AdminDeliveryView />;
}
