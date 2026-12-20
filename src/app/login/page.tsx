import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";

export const metadata: Metadata = {
  title: "Sign In | D smocks",
  description: "Sign in or create your D smocks account.",
};

export default function LoginPage() {
  return <AuthView initialMode="login" />;
}
