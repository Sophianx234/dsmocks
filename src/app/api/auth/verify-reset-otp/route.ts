import { NextResponse } from "next/server";
import {
  findLatestActiveOtpByEmail,
  issuePasswordResetToken,
  normalizeEmail,
  verifyAndConsumeOtpChallenge,
} from "@/lib/server-auth-store";

interface VerifyResetOtpBody {
  email?: string;
  otp?: string;
}

export async function POST(request: Request) {
  let body: VerifyResetOtpBody;
  try {
    body = (await request.json()) as VerifyResetOtpBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const email = normalizeEmail(body.email || "");
  const otp = body.otp?.replace(/\D/g, "") || "";

  if (!email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (otp.length !== 6) {
    return NextResponse.json(
      { ok: false, error: "Enter the complete 6-digit reset code." },
      { status: 400 },
    );
  }

  const challenge = await findLatestActiveOtpByEmail(email, "password_reset");
  if (!challenge) {
    return NextResponse.json(
      {
        ok: false,
        error: "No active reset code found for this email. Request a new code.",
      },
      { status: 404 },
    );
  }

  const verification = await verifyAndConsumeOtpChallenge({
    challenge,
    submittedCode: otp,
  });

  if (!verification.ok) {
    const status =
      verification.reason === "expired"
        ? 410
        : verification.reason === "locked"
          ? 429
          : 401;
    return NextResponse.json(
      {
        ok: false,
        reason: verification.reason,
        remainingAttempts: verification.remainingAttempts,
        error: verification.error,
      },
      { status },
    );
  }

  const { resetToken, expiresAt } = await issuePasswordResetToken(
    challenge.userId,
  );

  return NextResponse.json({
    ok: true,
    verified: true,
    resetToken,
    expiresAt,
  });
}
