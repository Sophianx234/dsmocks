"use client";

import { useEffect, useState } from "react";
import {
  MdCheckCircle,
  MdDeleteOutline,
  MdLockOutline,
  MdMailOutline,
  MdPersonAddAlt,
  MdPersonOutline,
  MdVisibility,
  MdVisibilityOff,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import type {
  TeamInviteRecord,
  TeamInviteRole,
} from "@/lib/server-team-store";

type SettingsTab = "Profile" | "Password" | "Team";

const SETTINGS_TABS: readonly {
  id: SettingsTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "Profile", label: "Profile", Icon: MdPersonOutline },
  { id: "Password", label: "Password", Icon: MdLockOutline },
  { id: "Team", label: "Team", Icon: MdPersonAddAlt },
];

const TEAM_ROLES: readonly TeamInviteRole[] = [
  "Admin",
  "Store Manager",
  "Fulfillment Staff",
  "Support",
];

interface SettingsUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  emailVerified: boolean;
  createdAt?: string;
}

export function AdminSettingsView() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("Profile");
  const [user, setUser] = useState<SettingsUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Password Tab State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  // Team Tab State
  const [invites, setInvites] = useState<TeamInviteRecord[]>([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [inviteName, setInviteName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<TeamInviteRole>("Store Manager");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [teamFeedback, setTeamFeedback] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);
  const [pendingRevoke, setPendingRevoke] = useState<TeamInviteRecord | null>(
    null,
  );
  const [isRevoking, setIsRevoking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (payload: { authenticated?: boolean; user?: SettingsUser } | null) => {
          if (cancelled) return;
          setUser(
            payload?.authenticated && payload.user ? payload.user : null,
          );
          setLoadingUser(false);
        },
      )
      .catch(() => {
        if (!cancelled) setLoadingUser(false);
      });

    void fetch("/api/admin/team", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { invites?: TeamInviteRecord[] } | null) => {
        if (cancelled) return;
        if (Array.isArray(payload?.invites)) {
          setInvites(payload.invites);
        }
        setLoadingInvites(false);
      })
      .catch(() => {
        if (!cancelled) setLoadingInvites(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordFeedback({
        kind: "error",
        text: "New password must be at least 8 characters long.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        kind: "error",
        text: "New password and confirmation do not match.",
      });
      return;
    }

    setPasswordBusy(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setPasswordFeedback({
          kind: "error",
          text: payload.error || "Could not update password.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        kind: "success",
        text: payload.message || "Your password has been updated successfully.",
      });
    } catch {
      setPasswordFeedback({
        kind: "error",
        text: "Network error while updating password.",
      });
    } finally {
      setPasswordBusy(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamFeedback(null);

    if (!inviteEmail.trim().includes("@")) {
      setTeamFeedback({
        kind: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setInviteBusy(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inviteName.trim(),
          email: inviteEmail.trim(),
          role: inviteRole,
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        invite?: TeamInviteRecord;
        emailSent?: boolean;
        emailError?: string | null;
        error?: string;
      };

      if (!res.ok || !payload.ok || !payload.invite) {
        setTeamFeedback({
          kind: "error",
          text: payload.error || "Could not send invitation.",
        });
        return;
      }

      setInvites((prev) => [
        payload.invite!,
        ...prev.filter(
          (i) => i.email.toLowerCase() !== payload.invite!.email.toLowerCase(),
        ),
      ]);
      setInviteName("");
      setInviteEmail("");
      setTeamFeedback({
        kind: payload.emailSent ? "success" : "error",
        text: payload.emailSent
          ? `Invitation email sent to ${payload.invite.email} as ${payload.invite.role}.`
          : `Invite saved, but email failed to send: ${payload.emailError || "Check Resend configuration."}`,
      });
    } catch {
      setTeamFeedback({
        kind: "error",
        text: "Network error while sending invitation.",
      });
    } finally {
      setInviteBusy(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!pendingRevoke) return;
    setIsRevoking(true);
    try {
      const res = await fetch(
        `/api/admin/team?id=${encodeURIComponent(pendingRevoke.id)}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        setInvites((prev) => prev.filter((i) => i.id !== pendingRevoke.id));
        setTeamFeedback({
          kind: "success",
          text: `Revoked invitation for ${pendingRevoke.email}.`,
        });
      } else {
        setTeamFeedback({
          kind: "error",
          text: "Could not revoke invitation.",
        });
      }
    } finally {
      setIsRevoking(false);
      setPendingRevoke(null);
    }
  };

  const isAdmin = user?.role === "admin";
  const joinedLabel = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  return (
    <AdminShell activeSection="Settings">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div>
          <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#141820]">
            Settings
          </h1>
          <p className="mt-0.5 text-[13px] text-[#5c6574]">
            View your profile, update your password, and manage team
            invitations.
          </p>
        </div>

        {/* Clean 3-Tab Navigation */}
        <div
          role="tablist"
          aria-label="Settings tabs"
          className="inline-flex w-fit flex-wrap items-center gap-1 rounded-[3px] border border-[#e6eaf0] bg-surface p-1"
        >
          {SETTINGS_TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-[3px] px-4 text-[13px] font-semibold transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-[#4a5260] hover:bg-background hover:text-[#141820]"
                }`}
              >
                <Icon className="size-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: PROFILE (Read-Only View) */}
        {activeTab === "Profile" && (
          <section
            aria-label="Profile information"
            className="max-w-[720px] rounded-[4px] border border-[#e6eaf0] bg-surface p-6 sm:p-7"
          >
            <h2 className="text-[16px] font-semibold text-[#141820]">
              Profile
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#6d7685]">
              Your account details are shown below in read-only mode.
            </p>

            {loadingUser ? (
              <p className="mt-6 font-mono text-[12.5px] text-muted-foreground">
                Loading profile...
              </p>
            ) : !user ? (
              <p className="mt-6 text-[13px] text-[#c83232]">
                Sign in to view your profile details.
              </p>
            ) : (
              <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-[#eff2f6] pt-6 sm:grid-cols-2">
                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Full Name
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-[#141820]">
                    {user.fullName}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Email Address
                  </dt>
                  <dd className="mt-1 font-mono text-[13.5px] text-[#141820]">
                    {user.email}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Phone Number
                  </dt>
                  <dd className="mt-1 font-mono text-[13.5px] text-[#141820]">
                    {user.phone || "Not provided"}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Role
                  </dt>
                  <dd className="mt-1">
                    <span className="inline-flex rounded-[3px] bg-primary/10 px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-primary uppercase">
                      {user.role}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Email Verification
                  </dt>
                  <dd className="mt-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-[3px] px-2.5 py-0.5 font-mono text-[11.5px] font-semibold ${
                        user.emailVerified
                          ? "bg-[#e6f7ee] text-[#15803d]"
                          : "bg-[#fef3c7] text-[#b45309]"
                      }`}
                    >
                      {user.emailVerified && (
                        <MdCheckCircle className="size-3.5" />
                      )}
                      {user.emailVerified ? "Verified" : "Pending"}
                    </span>
                  </dd>
                </div>

                <div>
                  <dt className="text-[11.5px] font-semibold tracking-[0.06em] text-[#6d7685] uppercase">
                    Member Since
                  </dt>
                  <dd className="mt-1 text-[13.5px] text-[#141820]">
                    {joinedLabel}
                  </dd>
                </div>
              </dl>
            )}
          </section>
        )}

        {/* TAB 2: PASSWORD */}
        {activeTab === "Password" && (
          <section
            aria-label="Change password"
            className="max-w-[540px] rounded-[4px] border border-[#e6eaf0] bg-surface p-6 sm:p-7"
          >
            <h2 className="text-[16px] font-semibold text-[#141820]">
              Password
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#6d7685]">
              Update your account password. Use at least 8 characters.
            </p>

            <form
              onSubmit={(e) => void handleChangePassword(e)}
              className="mt-6 flex flex-col gap-4 border-t border-[#eff2f6] pt-6"
            >
              <div>
                <label
                  htmlFor="settings-current-password"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Current Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="settings-current-password"
                    type={showCurrent ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface pr-10 pl-3.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((p) => !p)}
                    aria-label={
                      showCurrent ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6d7685] hover:text-primary"
                  >
                    {showCurrent ? (
                      <MdVisibilityOff className="size-4.5" />
                    ) : (
                      <MdVisibility className="size-4.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-new-password"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  New Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="settings-new-password"
                    type={showNew ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface pr-10 pl-3.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((p) => !p)}
                    aria-label={showNew ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6d7685] hover:text-primary"
                  >
                    {showNew ? (
                      <MdVisibilityOff className="size-4.5" />
                    ) : (
                      <MdVisibility className="size-4.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="settings-confirm-password"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Confirm New Password
                </label>
                <input
                  id="settings-confirm-password"
                  type={showNew ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                />
              </div>

              {passwordFeedback && (
                <p
                  className={`rounded-[3px] border px-3 py-2 text-[12.5px] font-medium ${
                    passwordFeedback.kind === "success"
                      ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]"
                      : "border-[#f8caca] bg-[#fff5f5] text-[#c83232]"
                  }`}
                >
                  {passwordFeedback.text}
                </p>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={passwordBusy}
                  className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-60"
                >
                  {passwordBusy ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 3: TEAM (Admin-only Invites + Revoke) */}
        {activeTab === "Team" && (
          <div className="flex max-w-[820px] flex-col gap-5">
            {isAdmin ? (
              <section
                aria-label="Invite team member"
                className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6 sm:p-7"
              >
                <h2 className="text-[16px] font-semibold text-[#141820]">
                  Invite Team Member
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#6d7685]">
                  Assign a role and send an email invitation via Resend.
                </p>

                <form
                  onSubmit={(e) => void handleSendInvite(e)}
                  className="mt-5 grid grid-cols-1 gap-3.5 border-t border-[#eff2f6] pt-5 sm:grid-cols-[1fr_1.3fr_170px_auto] sm:items-end"
                >
                  <div>
                    <label
                      htmlFor="team-invite-name"
                      className="block text-[12px] font-semibold text-[#141820]"
                    >
                      Name
                    </label>
                    <input
                      id="team-invite-name"
                      type="text"
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      placeholder="Full name"
                      className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="team-invite-email"
                      className="block text-[12px] font-semibold text-[#141820]"
                    >
                      Email Address
                    </label>
                    <input
                      id="team-invite-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="member@dsmocks.com"
                      className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="team-invite-role"
                      className="block text-[12px] font-semibold text-[#141820]"
                    >
                      Role
                    </label>
                    <select
                      id="team-invite-role"
                      value={inviteRole}
                      onChange={(e) =>
                        setInviteRole(e.target.value as TeamInviteRole)
                      }
                      className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                    >
                      {TEAM_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={inviteBusy}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-60"
                  >
                    <MdMailOutline className="size-4" />
                    <span>{inviteBusy ? "Sending..." : "Send Invite"}</span>
                  </button>
                </form>

                {teamFeedback && (
                  <p
                    className={`mt-4 rounded-[3px] border px-3 py-2 text-[12.5px] font-medium ${
                      teamFeedback.kind === "success"
                        ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d]"
                        : "border-[#f8caca] bg-[#fff5f5] text-[#c83232]"
                    }`}
                  >
                    {teamFeedback.text}
                  </p>
                )}
              </section>
            ) : (
              <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6 text-[13px] text-[#5c6574]">
                Only users with the <strong>Admin</strong> role can invite or
                revoke team members.
              </div>
            )}

            {/* Pending Invitations List */}
            <section
              aria-label="Team invitations"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface"
            >
              <div className="border-b border-[#eff2f6] px-6 py-4">
                <h3 className="text-[15px] font-semibold text-[#141820]">
                  Sent Invitations
                </h3>
              </div>

              {loadingInvites ? (
                <div className="px-6 py-10 text-center font-mono text-[12.5px] text-muted-foreground">
                  Loading invitations...
                </div>
              ) : invites.length === 0 ? (
                <div className="px-6 py-10 text-center text-[13px] text-muted-foreground">
                  No pending invitations yet.
                </div>
              ) : (
                <ul className="divide-y divide-[#eff2f6]">
                  {invites.map((invite) => (
                    <li
                      key={invite.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-[#141820]">
                            {invite.name}
                          </span>
                          <span className="rounded-[2px] bg-primary/10 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-primary">
                            {invite.role}
                          </span>
                          <span className="rounded-[2px] bg-[#fef3c7] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#b45309]">
                            {invite.status}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[12px] text-[#5c6574]">
                          {invite.email}
                        </p>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setPendingRevoke(invite)}
                          className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#f3c4c4] bg-[#fff5f5] px-3 text-[12px] font-semibold text-[#c83232] transition-colors hover:bg-[#fee2e2]"
                        >
                          <MdDeleteOutline className="size-4" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Custom Confirmation Modal: Revoke Invite */}
      {pendingRevoke && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            onClick={() => {
              if (!isRevoking) setPendingRevoke(null);
            }}
            className="fixed inset-0 bg-[#141820]/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-[420px] rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl">
            <h2 className="font-serif text-[23px] text-[#141820]">
              Revoke invitation?
            </h2>
            <p className="mt-2 text-[13.5px] text-[#5c6574]">
              Cancel the pending invitation for{" "}
              <strong className="text-[#141820]">{pendingRevoke.email}</strong>{" "}
              ({pendingRevoke.role})? They will no longer be able to use the
              invite link.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                disabled={isRevoking}
                onClick={() => setPendingRevoke(null)}
                className="h-9 cursor-pointer rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isRevoking}
                onClick={() => void handleConfirmRevoke()}
                className="h-9 cursor-pointer rounded-[3px] bg-[#c83232] px-4 text-[12.5px] font-semibold text-white hover:bg-[#a92626] disabled:opacity-60"
              >
                {isRevoking ? "Revoking..." : "Revoke Invite"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
