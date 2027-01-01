import { NextResponse } from "next/server";
import { requireAdminSession, requirePermission } from "@/lib/admin-auth";
import { resolveAuthAppUrl, sendTeamInviteEmail } from "@/lib/resend-email";
import { recordAuditEvent } from "@/lib/server-audit-log";
import {
  createTeamInvite,
  listTeamInvites,
  revokeTeamInvite,
  type TeamInviteRole,
} from "@/lib/server-team-store";

const ALLOWED_ROLES = new Set<TeamInviteRole>([
  "Admin",
  "Store Manager",
  "Fulfillment Staff",
  "Support",
]);

export async function GET(request: Request) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const invites = await listTeamInvites();
  return NextResponse.json({
    ok: true,
    isAdmin: auth.role === "admin",
    invites,
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission(request, "team:manage");
  if (!auth.ok) return auth.response;
  const sessionData = { user: auth.user };

  let body: { name?: string; email?: string; role?: string } = {};
  try {
    body = (await request.json()) as {
      name?: string;
      email?: string;
      role?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const name = body.name?.trim() || "";
  const email = body.email?.trim().toLowerCase() || "";
  const role = (body.role?.trim() || "Store Manager") as TeamInviteRole;

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (!ALLOWED_ROLES.has(role)) {
    return NextResponse.json(
      { ok: false, error: "Please select a valid team role." },
      { status: 400 },
    );
  }

  const invite = await createTeamInvite({
    name: name || email.split("@")[0],
    email,
    role,
    invitedBy: sessionData.user.fullName || sessionData.user.email,
  });

  const appUrl = await resolveAuthAppUrl(request);
  const acceptUrl = `${appUrl}/accept-invite?token=${encodeURIComponent(invite.token)}`;

  const emailResult = await sendTeamInviteEmail({
    to: invite.email,
    inviteeName: invite.name,
    inviterName: invite.invitedBy,
    role: invite.role,
    acceptUrl,
  });

  await recordAuditEvent({
    actor: auth.user,
    action: "team.invite_sent",
    resource: "team",
    targetId: invite.email,
    summary: `Invited ${invite.name} (${invite.email}) as ${invite.role}`,
  });

  return NextResponse.json({
    ok: true,
    invite,
    emailSent: emailResult.sent,
    emailError: emailResult.sent ? null : emailResult.error ?? null,
  });
}

export async function DELETE(request: Request) {
  const auth = await requirePermission(request, "team:manage");
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const id = url.searchParams.get("id")?.trim() || "";
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Invitation id is required." },
      { status: 400 },
    );
  }

  const revoked = await revokeTeamInvite(id);
  if (revoked) {
    await recordAuditEvent({
      actor: auth.user,
      action: "team.invite_revoked",
      resource: "team",
      targetId: id,
      summary: `Revoked team invitation ${id}`,
    });
  }
  return NextResponse.json({ ok: revoked, id });
}
