"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  MdArrowForward,
  MdCheckCircle,
  MdErrorOutline,
  MdMailOutline,
  MdRefresh,
} from "react-icons/md";

interface VerifyResponsePayload {
  ok: boolean;
  verified?: boolean;
  alreadyVerified?: boolean;
  expired?: boolean;
  email?: string;
  welcomeEmailSent?: boolean;
  error?: string;
  user?: {
    id: string;
    fullName: string;
    email: string;
  };
}

export function VerifyEmailView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [state, setState] = useState<{
    loading: boolean;
    result: VerifyResponsePayload | null;
  }>({
    loading: Boolean(token),
    result: null,
  });

  const [resendEmail, setResendEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{
    ok: boolean;
    message: string;
    devUrl?: string;
  } | null>(null);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    void fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json())
      .then((data: VerifyResponsePayload) => {
        if (cancelled) return;
        if (data.email) {
          setResendEmail(data.email);
        }
        setState({ loading: false, result: data });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          loading: false,
          result: {
            ok: false,
            error: "Network error while verifying your email link.",
          },
        });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleResendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = resendEmail.trim();
    if (!target.includes("@")) {
      setResendFeedback({
        ok: false,
        message: "Enter a valid email address.",
      });
      return;
    }

    setResendLoading(true);
    setResendFeedback(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        alreadyVerified?: boolean;
        message?: string;
        emailError?: string | null;
        error?: string;
        verificationUrl?: string;
      };

      if (!res.ok || !payload.ok) {
        setResendFeedback({
          ok: false,
          message: payload.error || "Could not resend verification email.",
        });
      } else if (payload.alreadyVerified) {
        setResendFeedback({
          ok: true,
          message: "Your email is already verified. You can sign in now.",
        });
      } else if (payload.emailSent === false) {
        setResendFeedback({
          ok: false,
          message:
            payload.emailError ||
            "Resend could not deliver to this email address.",
          devUrl: payload.verificationUrl,
        });
      } else {
        setResendFeedback({
          ok: true,
          message: `A fresh verification link was sent to ${target}.`,
        });
      }
    } catch {
      setResendFeedback({
        ok: false,
        message: "Network error while resending verification email.",
      });
    } finally {
      setResendLoading(false);
    }
  };

  const { loading, result } = state;
  const firstName =
    result?.user?.fullName?.trim().split(/\s+/)[0] || "there";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="w-full border-b border-[#e5e9f0] bg-surface">
        <div className="mx-auto flex h-[74px] w-full max-w-[960px] items-center justify-between px-6 sm:px-10">
          <Link
            href="/"
            aria-label="D smocks home"
            className="inline-flex items-center transition-opacity hover:opacity-85"
          >
            <Image
              src="/imgs/logo-v2.png"
              alt="D smocks"
              width={1532}
              height={320}
              loading="eager"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <Link
            href="/login"
            className="text-[13px] font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-6 py-12 sm:px-10">
        {loading ? (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-8 text-center sm:p-10">
            <MdRefresh className="mx-auto size-9 animate-spin text-primary" />
            <h1 className="mt-4 font-serif text-2xl text-[#141820] sm:text-3xl">
              Verifying your email...
            </h1>
            <p className="mt-2 text-[13px] text-[#6d7685]">
              Confirming your verification link with D smocks.
            </p>
          </div>
        ) : result?.ok ? (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-7 text-center sm:p-10">
            <span className="mx-auto inline-flex size-12 items-center justify-center rounded-[3px] border border-[#bbf7d0] bg-[#eefaf4] text-[#15803d]">
              <MdCheckCircle className="size-7" />
            </span>

            <p className="mt-4 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#15803d] uppercase">
              {result.alreadyVerified ? "Already Verified" : "Email Verified"}
            </p>
            <h1 className="mt-1.5 font-serif text-[28px] leading-tight tracking-[-0.02em] text-[#141820] sm:text-[32px]">
              Welcome to D smocks, {firstName}.
            </h1>
            <p className="mx-auto mt-2.5 max-w-[40ch] text-[13.5px] leading-relaxed text-[#5c6574]">
              {result.alreadyVerified
                ? "Your email address was already confirmed. You're ready to shop and track your orders."
                : "Your account email is now confirmed. We've unlocked saved delivery details and order updates for your account."}
            </p>

            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link
                href="/shop"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[3px] bg-primary px-6 text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
              >
                <span>Explore Collection</span>
                <MdArrowForward className="size-4" />
              </Link>

              <button
                type="button"
                onClick={() => router.push("/login")}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary"
              >
                Go to Sign In
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-7 sm:p-9">
            <div className="text-center">
              <span className="mx-auto inline-flex size-11 items-center justify-center rounded-[3px] border border-[#f8caca] bg-[#fff5f5] text-[#c83232]">
                <MdErrorOutline className="size-6" />
              </span>

              <h1 className="mt-3.5 font-serif text-2xl tracking-[-0.02em] text-[#141820] sm:text-[28px]">
                {result?.expired
                  ? "Verification Link Expired"
                  : !token
                    ? "Check Your Email"
                    : "Invalid Verification Link"}
              </h1>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#5c6574]">
                {result?.error ||
                  "Enter your email address below to request a new verification link."}
              </p>
            </div>

            {resendFeedback && (
              <div
                className={`mt-5 rounded-[3px] border px-3.5 py-2.5 text-[12.5px] font-medium ${
                  resendFeedback.ok
                    ? "border-[#bbf7d0] bg-[#eefaf4] text-[#15803d]"
                    : "border-[#f8caca] bg-[#fff5f5] text-[#b91c1c]"
                }`}
              >
                <p>{resendFeedback.message}</p>
                {resendFeedback.devUrl && (
                  <Link
                    href={resendFeedback.devUrl}
                    className="mt-1.5 inline-block font-mono text-[11.5px] font-semibold text-primary underline"
                  >
                    Verify now (dev fallback link) &rarr;
                  </Link>
                )}
              </div>
            )}

            <form
              onSubmit={handleResendSubmit}
              className="mt-6 flex flex-col gap-3.5"
            >
              <div>
                <label
                  htmlFor="resend-verify-email"
                  className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                >
                  Email address
                </label>
                <div className="relative">
                  <MdMailOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                  <input
                    id="resend-verify-email"
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="hello@dsmocks.com"
                    className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={resendLoading}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
              >
                {resendLoading
                  ? "Sending new link..."
                  : "Send New Verification Link"}
              </button>
            </form>

            <p className="mt-5 text-center text-[13px] text-muted-foreground">
              Need to start over?{" "}
              <Link
                href="/signup"
                className="font-semibold text-primary hover:underline"
              >
                Create account
              </Link>
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
