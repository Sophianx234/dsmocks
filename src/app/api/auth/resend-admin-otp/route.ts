import { NextResponse } from "next/server";
import { maskEmailAddress } from "@/lib/auth-crypto";
import { sendAdminOtpEmail } from "@/lib/resend-email";
import {
  createOtpChallenge,
  findOtpChallengeById,
  findUserById,
} from "@/lib/server-auth-store";

export async function POST(request: Request) {
  let body: { challengeId?: string };
  try {
    body = (await request.json()) as { challengeId?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const challengeId = body.challengeId?.trim() || "";
  if (!challengeId) {
    return NextResponse.json(
      { ok: false, error: "Verification session missing." },
      { status: 400 },
    );
  }

  const previous = await findOtpChallengeById(challengeId);
  if (!previous || previous.purpose !== "admin_login") {
    return NextResponse.json(
      { ok: false, error: "Verification session expired. Sign in again." },
      { status: 404 },
    );
  }

  const user = await findUserById(previous.userId);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin account not found." },
      { status: 404 },
    );
  }

  const { challenge, code } = await createOtpChallenge({
    userId: user.id,
    email: user.email,
    purpose: "admin_login",
  });

  const emailResult = await sendAdminOtpEmail({
    to: user.email,
    fullName: user.fullName,
    otpCode: code,
    expiresMinutes: 10,
  });

  return NextResponse.json({
    ok: true,
    challengeId: challenge.id,
    emailMasked: maskEmailAddress(user.email),
    expiresAt: challenge.expiresAt,
    emailSent: emailResult.sent,
    emailError: emailResult.sent ? null : emailResult.error ?? null,
    ...(!emailResult.sent && process.env.NODE_ENV !== "production"
      ? { devOtp: code }
      : {}),
  });
}
