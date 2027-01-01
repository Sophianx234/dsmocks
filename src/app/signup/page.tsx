import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a D smocks account for seamless checkout and order tracking.",
  robots: NOINDEX_ROBOTS,
};

export default function SignupPage() {
  return <AuthView initialMode="signup" />;
}
