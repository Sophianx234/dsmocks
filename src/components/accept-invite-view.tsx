"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  MdErrorOutline,
  MdLockOutline,
  MdMailOutline,
  MdPersonOutline,
  MdPhone,
  MdVisibility,
  MdVisibilityOff,
} from "react-icons/md";
import { OtpInput } from "@/components/otp-input";

interface InviteSummary {
  name: string;
  email: string;
  role: string;
  invitedBy: string;
}

export function AcceptInviteView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [loading, setLoading] = useState(Boolean(token));
  const [invite, setInvite] = useState<InviteSummary | null>(null);
  const [error, setError] = useState<string | null>(
    token ? null : "Invitation token is missing.",
  );

  // Step 1: Account details
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Step 2: Mandatory 6-digit OTP verification
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpEmailMasked, setOtpEmailMasked] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendingOtp, setResendingOtp] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    void fetch(`/api/admin/team/invite?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then(
        (payload: {
          valid?: boolean;
          invite?: InviteSummary;
          error?: string;
        }) => {
          if (cancelled) return;
          if (!payload.valid || !payload.invite) {
            setError(
              payload.error ||
                "This invitation link is invalid, expired, or has been revoked.",
            );
          } else {
            setInvite(payload.invite);
            setFullName(payload.invite.name || "");
          }
          setLoading(false);
        },
      )
      .catch(() => {
        if (!cancelled) {
          setError("Could not validate invitation link. Please try again.");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!fullName.trim()) {
      setSubmitError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        requiresOtp?: boolean;
        challengeId?: string;
        emailMasked?: string;
        emailSent?: boolean;
        emailError?: string | null;
        devOtp?: string;
        error?: string;
      };

      if (!res.ok || !payload.ok || !payload.challengeId) {
        setSubmitError(payload.error || "Could not accept invitation.");
        return;
      }

      setOtpChallengeId(payload.challengeId);
      setOtpEmailMasked(payload.emailMasked || invite?.email || "");
      setOtpCode("");
      setOtpError(null);
      setOtpNotice(
        payload.emailSent
          ? `We sent a 6-digit verification code to ${payload.emailMasked}.`
          : payload.devOtp
            ? `Email service unavailable in dev. Use code: ${payload.devOtp}`
            : payload.emailError ||
              "Could not send email code. Click resend below.",
      );
    } catch {
      setSubmitError("Network error while creating your account.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpChallengeId) return;
    setOtpError(null);

    if (otpCode.trim().length !== 6) {
      setOtpError("Please enter the full 6-digit verification code.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/auth/verify-admin-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: otpChallengeId,
          code: otpCode.trim(),
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setOtpError(payload.error || "Invalid or expired verification code.");
        return;
      }

      router.push(payload.redirectTo || "/admin");
      router.refresh();
    } catch {
      setOtpError("Network error while verifying code.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpChallengeId) return;
    setResendingOtp(true);
    setOtpError(null);
    try {
      const res = await fetch("/api/auth/resend-admin-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: otpChallengeId }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        challengeId?: string;
        emailSent?: boolean;
        devOtp?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setOtpError(payload.error || "Could not resend verification code.");
        return;
      }
      if (payload.challengeId) setOtpChallengeId(payload.challengeId);
      setOtpNotice(
        payload.emailSent
          ? "A new 6-digit code has been sent to your email."
          : payload.devOtp
            ? `Email service unavailable in dev. New code: ${payload.devOtp}`
            : "Verification code refreshed.",
      );
    } catch {
      setOtpError("Network error while resending code.");
    } finally {
      setResendingOtp(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="w-full border-b border-[#e5e9f0] bg-surface">
        <div className="mx-auto flex h-[72px] w-full max-w-[960px] items-center justify-between px-6 sm:px-10">
          <Link href="/" aria-label="D smocks home">
            <Image
              src="/imgs/logo-v2.png"
              alt="D smocks"
              width={1532}
              height={320}
              loading="eager"
              className="h-7 w-auto object-contain sm:h-8"
            />
          </Link>
          <Link
            href="/login"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center px-6 py-12">
        {loading ? (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-8 text-center">
            <div className="mx-auto size-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
            <p className="mt-4 font-mono text-[12.5px] text-[#6d7685]">
              Verifying your invitation...
            </p>
          </div>
        ) : error || !invite ? (
          <div className="rounded-[4px] border border-[#f8caca] bg-surface p-8 text-center">
            <MdErrorOutline className="mx-auto size-11 text-[#c83232]" />
            <h1 className="mt-3 font-serif text-2xl text-[#141820]">
              Invitation Unavailable
            </h1>
            <p className="mt-2 text-[13.5px] text-[#5c6574]">{error}</p>
            <Link
              href="/login"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
            >
              Go to Sign In
            </Link>
          </div>
        ) : otpChallengeId ? (
          /* Step 2: Mandatory 6-Digit Email OTP Verification */
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-7 shadow-[0_2px_14px_rgba(15,23,42,0.04)] sm:p-8">
            <span className="inline-flex rounded-[2px] bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary uppercase">
              Step 2 of 2 &bull; Verification
            </span>
            <h1 className="mt-3 font-serif text-[28px] leading-tight text-[#141820]">
              Enter your security code
            </h1>
            <p className="mt-1.5 text-[13px] text-[#5c6574]">
              To complete your admin workspace sign-in, enter the 6-digit code
              sent to{" "}
              <strong className="font-mono text-[#141820]">
                {otpEmailMasked}
              </strong>
              .
            </p>

            <form
              onSubmit={(e) => void handleVerifyOtp(e)}
              className="mt-6 flex flex-col gap-5"
            >
              <OtpInput
                value={otpCode}
                onChange={setOtpCode}
                disabled={verifyingOtp}
              />

              {otpNotice && (
                <p className="rounded-[3px] border border-[#d6e4f7] bg-[#eef4fc] px-3 py-2 text-[12px] text-[#141820]">
                  {otpNotice}
                </p>
              )}

              {otpError && (
                <p className="rounded-[3px] border border-[#f8caca] bg-[#fff5f5] px-3 py-2 text-[12.5px] font-medium text-[#c83232]">
                  {otpError}
                </p>
              )}

              <button
                type="submit"
                disabled={verifyingOtp || otpCode.trim().length !== 6}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-55"
              >
                {verifyingOtp ? "Verifying..." : "Verify & Open Admin"}
              </button>

              <button
                type="button"
                disabled={resendingOtp}
                onClick={() => void handleResendOtp()}
                className="cursor-pointer text-center text-[12.5px] font-semibold text-primary hover:underline disabled:opacity-50"
              >
                {resendingOtp ? "Sending new code..." : "Resend verification code"}
              </button>
            </form>
          </div>
        ) : (
          /* Step 1: Confirm Details & Set Password */
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-7 shadow-[0_2px_14px_rgba(15,23,42,0.04)] sm:p-8">
            <span className="inline-flex rounded-[2px] bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary uppercase">
              Step 1 of 2 &bull; Role: {invite.role}
            </span>
            <h1 className="mt-3 font-serif text-[28px] leading-tight text-[#141820]">
              Join the D smocks team
            </h1>
            <p className="mt-1.5 text-[13px] text-[#5c6574]">
              <strong>{invite.invitedBy}</strong> invited you to the admin
              workspace. Confirm your details and set your password to continue
              to OTP verification.
            </p>

            <form
              onSubmit={(e) => void handleSubmitDetails(e)}
              className="mt-6 flex flex-col gap-4"
            >
              <div>
                <label
                  htmlFor="invite-fullname"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Full name
                </label>
                <div className="relative mt-1.5">
                  <MdPersonOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                  <input
                    id="invite-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface pr-3.5 pl-10 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-email"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Email address
                </label>
                <div className="relative mt-1.5">
                  <MdMailOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                  <input
                    id="invite-email"
                    type="email"
                    readOnly
                    value={invite.email}
                    className="h-10.5 w-full cursor-not-allowed rounded-[3px] border border-[#e3e7ef] bg-[#f3f5f8] pr-3.5 pl-10 font-mono text-[13px] text-[#5c6574]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-phone"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Phone number
                </label>
                <div className="relative mt-1.5">
                  <MdPhone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                  <input
                    id="invite-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="020 000 0000"
                    className="h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface pr-3.5 pl-10 font-mono text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="invite-password"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <MdLockOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                  <input
                    id="invite-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface pr-10 pl-10 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6d7685] hover:text-primary"
                  >
                    {showPassword ? (
                      <MdVisibilityOff className="size-4.5" />
                    ) : (
                      <MdVisibility className="size-4.5" />
                    )}
                  </button>
                </div>
              </div>

              {submitError && (
                <p className="rounded-[3px] border border-[#f8caca] bg-[#fff5f5] px-3 py-2 text-[12.5px] font-medium text-[#c83232]">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-60"
              >
                {submitting ? "Creating account..." : "Continue to OTP"}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
