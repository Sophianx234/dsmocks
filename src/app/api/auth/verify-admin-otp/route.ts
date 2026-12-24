import { NextResponse } from "next/server";
import { buildSessionCookieHeader } from "@/lib/auth-crypto";
import {
  createSessionRecord,
  findOtpChallengeById,
  findUserById,
  toPublicAuthUser,
  verifyAndConsumeOtpChallenge,
} from "@/lib/server-auth-store";

interface VerifyAdminOtpBody {
  challengeId?: string;
  otp?: string;
}

export async function POST(request: Request) {
  let body: VerifyAdminOtpBody;
  try {
    body = (await request.json()) as VerifyAdminOtpBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const challengeId = body.challengeId?.trim() || "";
  const otp = body.otp?.replace(/\D/g, "") || "";

  if (!challengeId) {
    return NextResponse.json(
      {
        ok: false,
        error: "Verification session missing. Please sign in again.",
      },
      { status: 400 },
    );
  }

  if (otp.length !== 6) {
    return NextResponse.json(
      { ok: false, error: "Enter the complete 6-digit verification code." },
      { status: 400 },
    );
  }

  const challenge = await findOtpChallengeById(challengeId);
  if (!challenge || challenge.purpose !== "admin_login") {
    return NextResponse.json(
      {
        ok: false,
        error: "Verification challenge not found. Please sign in again.",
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

  const user = await findUserById(challenge.userId);
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Admin account is no longer valid." },
      { status: 403 },
    );
  }

  const session = await createSessionRecord(user.id);
  const response = NextResponse.json({
    ok: true,
    user: toPublicAuthUser(user),
    redirectTo: "/admin",
  });

  response.headers.append(
    "Set-Cookie",
    buildSessionCookieHeader(session.token, request),
  );

  return response;
}
