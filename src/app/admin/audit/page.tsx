import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminAuditView } from "@/components/admin-audit-view";
import { SESSION_COOKIE_NAME } from "@/lib/auth-crypto";
import { hasPermission } from "@/lib/rbac";
import { getSessionWithUser } from "@/lib/server-auth-store";

export const metadata: Metadata = {
  title: "Audit Log | D smocks Admin",
  description:
    "Review privileged admin actions across orders, products, categories, delivery settings, customers, and team access.",
};

export default async function AdminAuditPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value?.trim();

  if (!token) {
    redirect("/login?next=/admin/audit");
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    redirect("/login?next=/admin/audit");
  }

  if (!hasPermission(sessionData.user.role, "audit:read")) {
    redirect("/admin");
  }

  return <AdminAuditView />;
}
