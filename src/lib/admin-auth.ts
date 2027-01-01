import { NextResponse } from "next/server";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import {
  getRoleLabel,
  hasPermission,
  isStaffRole,
  normalizeRole,
  type AppRole,
  type Permission,
} from "@/lib/rbac";
import { getSessionWithUser } from "@/lib/server-auth-store";

export type AdminAuthResult =
  | {
      ok: true;
      role: AppRole;
      user: NonNullable<Awaited<ReturnType<typeof getSessionWithUser>>>["user"];
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Verifies an active authenticated session with non-customer (admin/team) role.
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

  if (!isStaffRole(sessionData.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Admin portal access required." },
        { status: 403 },
      ),
    };
  }

  return {
    ok: true,
    role: normalizeRole(sessionData.user.role),
    user: sessionData.user,
  };
}

/**
 * Verifies an active authenticated session AND checks that the user's role grants `permission`.
 */
export async function requirePermission(
  request: Request,
  permission: Permission,
): Promise<AdminAuthResult> {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth;

  if (!hasPermission(auth.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          ok: false,
          error: `Your role (${getRoleLabel(auth.role)}) does not have permission for this action.`,
        },
        { status: 403 },
      ),
    };
  }

  return auth;
}
