import type { Metadata } from "next";
import { AdminPortalView } from "@/components/admin-portal-view";

export const metadata: Metadata = {
  title: "Admin Portal | D smocks",
  description:
    "D smocks store administration, sales analytics, inventory alerts, and order management.",
};

export default function AdminPage() {
  return <AdminPortalView />;
}
