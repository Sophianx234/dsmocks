import type { Metadata } from "next";
import { AdminSettingsView } from "@/components/admin-settings-view";

export const metadata: Metadata = {
  title: "Settings | D smocks Admin",
  description:
    "Manage D smocks store account preferences, payout card details, billing history, team roles, and MapTiler-tracked invoice locations.",
};

export default function AdminSettingsPage() {
  return <AdminSettingsView />;
}
