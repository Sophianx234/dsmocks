import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Reset Password",
  description:
    "Request a 6-digit OTP verification code to reset your D smocks password.",
  robots: NOINDEX_ROBOTS,
};

export default function ForgotPasswordPage() {
  return <AuthView initialMode="forgot" />;
}
