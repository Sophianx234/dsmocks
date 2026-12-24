import { NextResponse } from "next/server";
import {
  buildClearSessionCookieHeader,
  readSessionTokenFromRequest,
} from "@/lib/auth-crypto";
import { deleteSessionByToken } from "@/lib/server-auth-store";

export async function POST(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (token) {
    await deleteSessionByToken(token);
  }

  const response = NextResponse.json({ ok: true });
  response.headers.append("Set-Cookie", buildClearSessionCookieHeader());
  return response;
}
