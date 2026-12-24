import { NextResponse } from "next/server";
import {
  resolveAuthAppUrl,
  sendVerificationEmail,
} from "@/lib/resend-email";
import {
  findUserByEmailOrPhone,
  normalizeEmail,
  refreshVerificationToken,
} from "@/lib/server-auth-store";

export async function POST(request: Request) {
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
  if (!email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const user = await findUserByEmailOrPhone(email);
  if (!user) {
    // Do not leak whether an email exists
    return NextResponse.json({
      ok: true,
      emailSent: true,
      message:
        "If an unverified account matches that email, a new link has been sent.",
    });
  }

  if (user.emailVerified) {
    return NextResponse.json({
      ok: true,
      alreadyVerified: true,
      message: "Your email is already verified. You can sign in now.",
    });
  }

  const { user: refreshedUser, token } = await refreshVerificationToken(
    user.id,
  );
  if (!refreshedUser) {
    return NextResponse.json(
      { ok: false, error: "Could not refresh verification token." },
      { status: 500 },
    );
  }

  const appUrl = await resolveAuthAppUrl(request);
  const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(token)}`;
  const emailResult = await sendVerificationEmail({
    to: refreshedUser.email,
    fullName: refreshedUser.fullName,
    verifyUrl,
    appUrl,
  });

  return NextResponse.json({
    ok: true,
    emailSent: emailResult.sent,
    emailError: emailResult.sent ? null : emailResult.error ?? null,
    ...(!emailResult.sent && process.env.NODE_ENV !== "production"
      ? { verificationUrl: verifyUrl }
      : {}),
  });
}
