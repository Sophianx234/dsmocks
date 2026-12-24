import { NextResponse } from "next/server";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import {
  getSessionWithUser,
  toPublicAuthUser,
} from "@/lib/server-auth-store";

export async function GET(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: toPublicAuthUser(sessionData.user),
  });
}
