import { NextResponse } from "next/server";
import {
  buildSessionCookieHeader,
  hashPassword,
} from "@/lib/auth-crypto";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  resolveAuthAppUrl,
  sendVerificationEmail,
} from "@/lib/resend-email";
import {
  createSessionRecord,
  createUserRecord,
  findUserByEmailOrPhone,
  normalizeEmail,
  toPublicAuthUser,
} from "@/lib/server-auth-store";

interface SignupRequestBody {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

export async function POST(request: Request) {
  const limited = checkRateLimit(request, {
    key: "auth:signup",
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: SignupRequestBody;
  try {
    body = (await request.json()) as SignupRequestBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const fullName = body.fullName?.trim() || "";
  const email = normalizeEmail(body.email || "");
  const phone = body.phone?.trim() || "";
  const password = body.password || "";

  if (fullName.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Please enter your full name." },
      { status: 400 },
    );
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { ok: false, error: "Your password must be at least 8 characters." },
      { status: 400 },
    );
  }

  const existingUser = await findUserByEmailOrPhone(email);
  if (existingUser) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "An account with this email already exists. Try signing in instead.",
      },
      { status: 409 },
    );
  }

  const passwordHash = await hashPassword(password);
  const { user, persistedToD1 } = await createUserRecord({
    fullName,
    email,
    phone,
    passwordHash,
  });

  const session = await createSessionRecord(user.id);
  const appUrl = await resolveAuthAppUrl(request);
  const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(user.verificationToken || "")}`;

  const emailResult = await sendVerificationEmail({
    to: user.email,
    fullName: user.fullName,
    verifyUrl,
    appUrl,
  });

  const response = NextResponse.json(
    {
      ok: true,
      user: toPublicAuthUser(user),
      persistedToD1,
      emailSent: emailResult.sent,
      emailId: emailResult.id ?? null,
      emailError: emailResult.sent ? null : emailResult.error ?? null,
      // Provide fallback verification link in non-production when Resend sandbox restricts recipient
      ...(!emailResult.sent && process.env.NODE_ENV !== "production"
        ? { verificationUrl: verifyUrl }
        : {}),
    },
    { status: 201 },
  );

  response.headers.append(
    "Set-Cookie",
    buildSessionCookieHeader(session.token, request),
  );

  return response;
}
