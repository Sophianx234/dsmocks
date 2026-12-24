import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth-crypto";
import {
  deleteAllSessionsForUser,
  findLatestActiveOtpByEmail,
  findUserByResetToken,
  normalizeEmail,
  updateUserPasswordHash,
  verifyAndConsumeOtpChallenge,
} from "@/lib/server-auth-store";

interface ResetPasswordBody {
  resetToken?: string;
  email?: string;
  otp?: string;
  newPassword?: string;
}

export async function POST(request: Request) {
  let body: ResetPasswordBody;
  try {
    body = (await request.json()) as ResetPasswordBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const newPassword = body.newPassword || "";
  if (newPassword.length < 8) {
    return NextResponse.json(
      {
        ok: false,
        error: "Your new password must be at least 8 characters.",
      },
      { status: 400 },
    );
  }

  let targetUserId: string | null = null;

  // Primary Step 3 flow: use single-use resetToken issued after OTP verification
  const resetToken = body.resetToken?.trim() || "";
  if (resetToken) {
    const user = await findUserByResetToken(resetToken);
    if (!user) {
      return NextResponse.json(
        {
          ok: false,
          error: "Your reset session is invalid or has already been used.",
        },
        { status: 401 },
      );
    }
    if (
      user.resetTokenExpiresAt &&
      new Date(user.resetTokenExpiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: "Your reset session has expired. Please start again.",
        },
        { status: 410 },
      );
    }
    targetUserId = user.id;
  } else {
    // Fallback for direct API calls passing email + otp
    const email = normalizeEmail(body.email || "");
    const otp = body.otp?.replace(/\D/g, "") || "";
    if (!email.includes("@") || otp.length !== 6) {
      return NextResponse.json(
        {
          ok: false,
          error: "Verify your reset code before setting a new password.",
        },
        { status: 400 },
      );
    }

    const challenge = await findLatestActiveOtpByEmail(email, "password_reset");
    if (!challenge) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No active reset code found for this email. Request a new code.",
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
    targetUserId = challenge.userId;
  }

  const newHash = await hashPassword(newPassword);
  const updated = await updateUserPasswordHash(targetUserId, newHash);
  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Could not update password for this account." },
      { status: 500 },
    );
  }

  // Revoke all prior active sessions for security after password change
  await deleteAllSessionsForUser(targetUserId);

  return NextResponse.json({
    ok: true,
    message:
      "Your password has been updated. Please sign in with your new password.",
  });
}
