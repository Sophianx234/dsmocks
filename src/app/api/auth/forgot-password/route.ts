import { NextResponse } from "next/server";
import { maskEmailAddress } from "@/lib/auth-crypto";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendPasswordResetOtpEmail } from "@/lib/resend-email";
import {
  createOtpChallenge,
  findUserByEmailOrPhone,
  normalizeEmail,
} from "@/lib/server-auth-store";

export async function POST(request: Request) {
  const limited = checkRateLimit(request, {
    key: "auth:forgot-password",
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: { email?: string };
  try {
    body = (await request.json()) as { email?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email || "");
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const user = await findUserByEmailOrPhone(email);
  if (!user) {
    // Generic response prevents email enumeration
    return NextResponse.json({
      ok: true,
      emailMasked: maskEmailAddress(email),
      emailSent: true,
      message:
        "If an account exists for that email, we've sent a 6-digit reset code.",
    });
  }

  const { challenge, code } = await createOtpChallenge({
    userId: user.id,
    email: user.email,
    purpose: "password_reset",
  });

  const emailResult = await sendPasswordResetOtpEmail({
    to: user.email,
    fullName: user.fullName,
    otpCode: code,
    expiresMinutes: 15,
  });

  return NextResponse.json({
    ok: true,
    emailMasked: maskEmailAddress(user.email),
    expiresAt: challenge.expiresAt,
    emailSent: emailResult.sent,
    emailError: emailResult.sent ? null : emailResult.error ?? null,
    ...(!emailResult.sent && process.env.NODE_ENV !== "production"
      ? { devOtp: code }
      : {}),
  });
}
