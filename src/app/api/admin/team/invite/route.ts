import { NextResponse } from "next/server";
import { hashPassword, maskEmailAddress } from "@/lib/auth-crypto";
import { sendAdminOtpEmail } from "@/lib/resend-email";
import {
  createOtpChallenge,
  createUserRecord,
  findUserByEmailOrPhone,
} from "@/lib/server-auth-store";
import {
  findPendingInviteByToken,
  markTeamInviteAccepted,
  type TeamInviteRole,
} from "@/lib/server-team-store";

function mapTeamRoleToAuthRole(role: TeamInviteRole): string {
  switch (role) {
    case "Admin":
      return "admin";
    case "Store Manager":
      return "store_manager";
    case "Fulfillment Staff":
      return "fulfillment_staff";
    case "Support":
      return "support";
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token")?.trim() || "";

  if (!token) {
    return NextResponse.json(
      { valid: false, error: "Invitation token is missing." },
      { status: 400 },
    );
  }

  const invite = await findPendingInviteByToken(token);
  if (!invite) {
    return NextResponse.json(
      {
        valid: false,
        error: "This invitation link is invalid, expired, or has been revoked.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    valid: true,
    invite: {
      name: invite.name,
      email: invite.email,
      role: invite.role,
      invitedBy: invite.invitedBy,
    },
  });
}

export async function POST(request: Request) {
  let body: {
    token?: string;
    fullName?: string;
    phone?: string;
    password?: string;
  } = {};

  try {
    body = (await request.json()) as {
      token?: string;
      fullName?: string;
      phone?: string;
      password?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const token = body.token?.trim() || "";
  const fullName = body.fullName?.trim() || "";
  const phone = body.phone?.trim() || "";
  const password = body.password || "";

  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Invitation token is missing." },
      { status: 400 },
    );
  }

  const invite = await findPendingInviteByToken(token);
  if (!invite) {
    return NextResponse.json(
      {
        ok: false,
        error: "This invitation link is invalid, expired, or has been revoked.",
      },
      { status: 404 },
    );
  }

  if (!fullName) {
    return NextResponse.json(
      { ok: false, error: "Please confirm your full name." },
      { status: 400 },
    );
  }

  if (!phone) {
    return NextResponse.json(
      { ok: false, error: "Please enter your phone number." },
      { status: 400 },
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Password must be at least 8 characters long." },
      { status: 400 },
    );
  }

  const existing = await findUserByEmailOrPhone(invite.email);
  if (existing) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "An account with this email already exists. Please sign in instead.",
      },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const { user } = await createUserRecord({
    fullName,
    email: invite.email,
    phone,
    passwordHash,
    role: mapTeamRoleToAuthRole(invite.role),
    emailVerified: true,
  });

  await markTeamInviteAccepted(invite.id);

  // Do NOT issue a session cookie yet — require 6-digit email OTP verification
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
    requiresOtp: true,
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
