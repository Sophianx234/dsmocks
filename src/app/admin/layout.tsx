import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME } from "@/lib/auth-crypto";
import { NOINDEX_ROBOTS } from "@/lib/seo";
import { getSessionWithUser } from "@/lib/server-auth-store";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: NOINDEX_ROBOTS,
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value?.trim();

  if (!token) {
    redirect("/login?next=/admin");
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    redirect("/login?next=/admin");
  }

  if (sessionData.user.role === "customer") {
    redirect("/");
  }

  return children;
}
