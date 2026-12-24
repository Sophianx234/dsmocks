import { NextResponse } from "next/server";
import {
  hashPassword,
  readSessionTokenFromRequest,
  verifyPassword,
} from "@/lib/auth-crypto";
import {
  getSessionWithUser,
  updateUserPasswordHash,
} from "@/lib/server-auth-store";

export async function POST(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "You must be signed in to change your password." },
      { status: 401 },
    );
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    return NextResponse.json(
      { ok: false, error: "Session expired. Please sign in again." },
      { status: 401 },
    );
  }

  let body: { currentPassword?: string; newPassword?: string } = {};
  try {
    body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const currentPassword = body.currentPassword || "";
  const newPassword = body.newPassword || "";

  if (!currentPassword) {
    return NextResponse.json(
      { ok: false, error: "Please enter your current password." },
      { status: 400 },
    );
  }

  if (newPassword.length < 8) {
    return NextResponse.json(
      { ok: false, error: "New password must be at least 8 characters long." },
      { status: 400 },
    );
  }

  const matches = await verifyPassword(
    currentPassword,
    sessionData.user.passwordHash,
  );
  if (!matches) {
    return NextResponse.json(
      { ok: false, error: "Current password is incorrect." },
      { status: 400 },
    );
  }

  const nextHash = await hashPassword(newPassword);
  await updateUserPasswordHash(sessionData.user.id, nextHash);

  return NextResponse.json({
    ok: true,
    message: "Your password has been updated successfully.",
  });
}
