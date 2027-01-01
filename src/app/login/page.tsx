import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in or create your D smocks account.",
  robots: NOINDEX_ROBOTS,
};

export default function LoginPage() {
  return <AuthView initialMode="login" />;
}
