import { NextResponse } from "next/server";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import { getSessionWithUser } from "@/lib/server-auth-store";

export type AdminAuthResult =
  | {
      ok: true;
      user: NonNullable<Awaited<ReturnType<typeof getSessionWithUser>>>["user"];
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verifies an active authenticated session with non-customer (admin/team) role.
 * Returns a ready-to-return 401/403 NextResponse when unauthorized.
 */
export async function requireAdminSession(
  request: Request,
): Promise<AdminAuthResult> {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Authentication required." },
        { status: 401 },
      ),
    };
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Session expired. Please sign in again." },
        { status: 401 },
      ),
    };
  }

  if (sessionData.user.role === "customer") {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Admin access required." },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user: sessionData.user };
}
