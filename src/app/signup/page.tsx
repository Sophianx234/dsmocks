import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";

export const metadata: Metadata = {
  title: "Create Account | D smocks",
  description: "Create a D smocks account for seamless checkout and order tracking.",
};

export default function SignupPage() {
  return <AuthView initialMode="signup" />;
}
