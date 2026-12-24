import { NextResponse } from "next/server";
import { resolveAuthAppUrl, sendWelcomeEmail } from "@/lib/resend-email";
import {
  findUserByVerificationToken,
  markUserEmailVerified,
  toPublicAuthUser,
} from "@/lib/server-auth-store";

async function verifyToken(token: string, request: Request) {
  const cleanToken = token.trim();
  if (!cleanToken) {
    return NextResponse.json(
      { ok: false, error: "Verification token is missing." },
      { status: 400 },
    );
  }

  const user = await findUserByVerificationToken(cleanToken);
  if (!user) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "This verification link is invalid or has already been used.",
      },
      { status: 404 },
    );
  }

  if (user.emailVerified) {
    return NextResponse.json({
      ok: true,
      alreadyVerified: true,
      user: toPublicAuthUser(user),
    });
  }

  if (
    user.verificationTokenExpiresAt &&
    new Date(user.verificationTokenExpiresAt).getTime() <= Date.now()
  ) {
    return NextResponse.json(
      {
        ok: false,
        expired: true,
        email: user.email,
        error:
          "This verification link has expired. Request a fresh link below.",
      },
      { status: 410 },
    );
  }

  const verifiedUser = await markUserEmailVerified(user.id);
  if (!verifiedUser) {
    return NextResponse.json(
      { ok: false, error: "Could not complete email verification." },
      { status: 500 },
    );
  }

  const appUrl = await resolveAuthAppUrl(request);
  const welcomeEmail = await sendWelcomeEmail({
    to: verifiedUser.email,
    fullName: verifiedUser.fullName,
    appUrl,
  });

  return NextResponse.json({
    ok: true,
    verified: true,
    user: toPublicAuthUser(verifiedUser),
    welcomeEmailSent: welcomeEmail.sent,
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  return verifyToken(token, request);
}

export async function POST(request: Request) {
  let body: { token?: string };
  try {
    body = (await request.json()) as { token?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }
  return verifyToken(body.token || "", request);
}
