import type { Metadata } from "next";
import { AuthView } from "@/components/auth-view";

export const metadata: Metadata = {
  title: "Reset Password | D smocks",
  description:
    "Request a 6-digit OTP verification code to reset your D smocks password.",
};

export default function ForgotPasswordPage() {
  return <AuthView initialMode="forgot" />;
}
