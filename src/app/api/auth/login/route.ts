import { NextResponse } from "next/server";
import {
  buildSessionCookieHeader,
  maskEmailAddress,
  verifyPassword,
} from "@/lib/auth-crypto";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendAdminOtpEmail } from "@/lib/resend-email";
import {
  createOtpChallenge,
  createSessionRecord,
  findUserByEmailOrPhone,
  toPublicAuthUser,
} from "@/lib/server-auth-store";

interface LoginRequestBody {
  identifier?: string;
  password?: string;
}

export async function POST(request: Request) {
  const limited = checkRateLimit(request, {
    key: "auth:login",
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: LoginRequestBody;
  try {
    body = (await request.json()) as LoginRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const identifier = body.identifier?.trim() || "";
  const password = body.password || "";

  if (!identifier) {
    return NextResponse.json(
      { ok: false, error: "Please enter your email address or phone number." },
      { status: 400 },
    );
  }

  if (!password) {
    return NextResponse.json(
      { ok: false, error: "Please enter your password." },
      { status: 400 },
    );
  }

  const user = await findUserByEmailOrPhone(identifier);
  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Invalid email/phone or password." },
      { status: 401 },
    );
  }

  const passwordOk = await verifyPassword(password, user.passwordHash);
  if (!passwordOk) {
    return NextResponse.json(
      { ok: false, error: "Invalid email/phone or password." },
      { status: 401 },
    );
  }

  // Admin & invited team accounts MUST complete 6-digit email OTP verification before receiving a session cookie
  if (user.role !== "customer") {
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

  // Regular customer sign-in issues HttpOnly session immediately
  const session = await createSessionRecord(user.id);
  const response = NextResponse.json({
    ok: true,
    requiresOtp: false,
    user: toPublicAuthUser(user),
    redirectTo: "/shop",
  });

  response.headers.append(
    "Set-Cookie",
    buildSessionCookieHeader(session.token, request),
  );

  return response;
}
