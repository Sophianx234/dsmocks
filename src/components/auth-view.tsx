"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  MdAdd,
  MdArrowForward,
  MdCheck,
  MdCheckCircle,
  MdLockOutline,
  MdMailOutline,
  MdOutlineMarkEmailRead,
  MdOutlineShield,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
  MdPersonOutline,
  MdPhone,
  MdStar,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { OtpInput } from "@/components/otp-input";
import {
  addItemToCart,
  getCartServerSnapshot,
  isItemInCart,
  loadCartItems,
  subscribeCartStore,
} from "@/data/cart-store";
import {
  CATALOG_PRODUCTS,
  getProductHrefSlug,
  type ProductItem,
} from "@/data/products";
import { mapD1RowToProductItem, type D1ProductRow } from "@/lib/product-mapper";

type AuthMode = "login" | "signup" | "forgot";

interface AuthViewProps {
  initialMode?: "login" | "signup" | "forgot";
}

function OutlineBagSmallIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3.5"
        y="5.5"
        width="13"
        height="11.5"
        rx="1.5"
        strokeWidth="1.4"
      />
      <path
        d="M7.2 8.2C7.2 9.6 8.45 10.7 10 10.7C11.55 10.7 12.8 9.6 12.8 8.2"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AuthView({ initialMode = "login" }: AuthViewProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Login fields
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up fields
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [isSignupSubmitting, setIsSignupSubmitting] = useState(false);
  const [signupVerificationState, setSignupVerificationState] = useState<{
    fullName: string;
    email: string;
    emailSent: boolean;
    emailError: string | null;
    devVerifyUrl?: string;
    persistedToD1?: boolean;
  } | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  // Forgot password OTP states (3-step flow: request -> verify -> password)
  const [resetEmail, setResetEmail] = useState("");
  const [resetStep, setResetStep] = useState<"request" | "verify" | "password">(
    "request",
  );
  const [resetOtp, setResetOtp] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetEmailMasked, setResetEmailMasked] = useState("");
  const [resetDevOtp, setResetDevOtp] = useState<string | null>(null);
  const [resetEmailError, setResetEmailError] = useState<string | null>(null);
  const [isResetSubmitting, setIsResetSubmitting] = useState(false);
  const [resetResendCooldown, setResetResendCooldown] = useState(0);

  // Admin 2FA Login OTP states
  const [isLoginSubmitting, setIsLoginSubmitting] = useState(false);
  const [adminOtpChallenge, setAdminOtpChallenge] = useState<{
    challengeId: string;
    emailMasked: string;
    emailSent: boolean;
    emailError: string | null;
    devOtp?: string;
  } | null>(null);
  const [adminOtpCode, setAdminOtpCode] = useState("");
  const [isVerifyingAdminOtp, setIsVerifyingAdminOtp] = useState(false);
  const [adminOtpCooldown, setAdminOtpCooldown] = useState(0);
  const [isResendingAdminOtp, setIsResendingAdminOtp] = useState(false);

  // Interactive feedback states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [showcaseAdded, setShowcaseAdded] = useState(false);

  const getSafeNextPath = (): string | null => {
    if (typeof window === "undefined") return null;
    const raw = new URLSearchParams(window.location.search).get("next")?.trim();
    if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
    return raw;
  };

  const { formatAmount, formatPrice } = useCurrency();
  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const cartSummary = useMemo(() => {
    const inCart = cartItems.filter(isItemInCart);
    const count = inCart.reduce((sum, item) => sum + item.quantity, 0);
    const total = inCart.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    return { count, total };
  }, [cartItems]);

  const [showcaseProduct, setShowcaseProduct] = useState<ProductItem>(
    () => CATALOG_PRODUCTS[0],
  );

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/products", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { products?: D1ProductRow[] } | null) => {
        if (cancelled) return;
        const rows = Array.isArray(payload?.products)
          ? payload.products.filter(
              (r) => r.status !== "Non Active" && r.visibility !== "Hidden",
            )
          : [];
        if (rows.length === 0) return;
        const randomRow = rows[Math.floor(Math.random() * rows.length)];
        setShowcaseProduct(mapD1RowToProductItem(randomRow));
      })
      .catch(() => {
        // Keep initial product fallback cleanly if fetch fails
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showcaseSlug = getProductHrefSlug(showcaseProduct);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (adminOtpCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setAdminOtpCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [adminOtpCooldown]);

  useEffect(() => {
    if (resetResendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResetResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resetResendCooldown]);

  const isPasswordValid = signupPassword.length >= 8;
  const isResetPasswordValid = resetNewPassword.length >= 8;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setStatusBanner(null);
    setSignupVerificationState(null);
    setResendNotice(null);
    setAdminOtpChallenge(null);
    setAdminOtpCode("");
    setResetStep("request");
    setResetOtp("");
    setResetToken(null);
    setResetNewPassword("");
    setResetDevOtp(null);
    setResetEmailError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusBanner(null);

    if (!loginIdentifier.trim()) {
      setErrorMessage("Please enter your email address or phone number.");
      return;
    }
    if (!loginPassword) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsLoginSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        requiresOtp?: boolean;
        challengeId?: string;
        emailMasked?: string;
        emailSent?: boolean;
        emailError?: string | null;
        devOtp?: string;
        redirectTo?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error || "Invalid email/phone or password.",
        );
        return;
      }

      if (payload.requiresOtp && payload.challengeId) {
        setAdminOtpChallenge({
          challengeId: payload.challengeId,
          emailMasked: payload.emailMasked || "your admin email",
          emailSent: Boolean(payload.emailSent),
          emailError: payload.emailError ?? null,
          devOtp: payload.devOtp,
        });
        setAdminOtpCode("");
        setAdminOtpCooldown(30);
        return;
      }

      const safeNext = getSafeNextPath();
      const targetPath =
        payload.redirectTo === "/admin"
          ? "/admin"
          : safeNext || payload.redirectTo || "/shop";
      setStatusBanner(
        targetPath === "/checkout"
          ? "Signed in successfully — returning to checkout..."
          : "Signed in successfully — redirecting...",
      );
      router.push(targetPath);
      router.refresh();
    } catch {
      setErrorMessage("Unable to reach the server right now. Please try again.");
    } finally {
      setIsLoginSubmitting(false);
    }
  };

  const handleVerifyAdminOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminOtpChallenge) return;
    setErrorMessage(null);
    setStatusBanner(null);

    const cleanCode = adminOtpCode.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setErrorMessage("Enter the 6-digit verification code sent to your email.");
      return;
    }

    setIsVerifyingAdminOtp(true);
    try {
      const response = await fetch("/api/auth/verify-admin-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challengeId: adminOtpChallenge.challengeId,
          otp: cleanCode,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(payload.error || "Invalid or expired OTP code.");
        return;
      }

      setStatusBanner("Admin identity verified — entering Admin Portal...");
      router.push(payload.redirectTo || "/admin");
      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying your OTP code.");
    } finally {
      setIsVerifyingAdminOtp(false);
    }
  };

  const handleResendAdminOtp = async () => {
    if (!adminOtpChallenge || adminOtpCooldown > 0 || isResendingAdminOtp) {
      return;
    }
    setIsResendingAdminOtp(true);
    setErrorMessage(null);
    setStatusBanner(null);

    try {
      const response = await fetch("/api/auth/resend-admin-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: adminOtpChallenge.challengeId }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        challengeId?: string;
        emailMasked?: string;
        emailSent?: boolean;
        emailError?: string | null;
        devOtp?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.challengeId) {
        setErrorMessage(payload.error || "Could not resend OTP code.");
        return;
      }

      setAdminOtpChallenge({
        challengeId: payload.challengeId,
        emailMasked: payload.emailMasked || adminOtpChallenge.emailMasked,
        emailSent: Boolean(payload.emailSent),
        emailError: payload.emailError ?? null,
        devOtp: payload.devOtp,
      });
      setAdminOtpCode("");
      setAdminOtpCooldown(30);
      setStatusBanner(
        payload.emailSent
          ? "A new 6-digit verification code was sent to your email."
          : payload.emailError ||
              "Could not deliver OTP via Resend sandbox.",
      );
    } catch {
      setErrorMessage("Network error while resending OTP code.");
    } finally {
      setIsResendingAdminOtp(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusBanner(null);

    if (fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!signupEmail.trim().includes("@")) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!isPasswordValid) {
      setErrorMessage("Your password must be at least 8 characters.");
      return;
    }

    setIsSignupSubmitting(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: signupEmail.trim(),
          phone: signupPhone.trim(),
          password: signupPassword,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
        emailError?: string | null;
        verificationUrl?: string;
        persistedToD1?: boolean;
        user?: {
          fullName: string;
          email: string;
        };
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error || "Could not create your account. Please try again.",
        );
        return;
      }

      setSignupVerificationState({
        fullName: payload.user?.fullName || fullName.trim(),
        email: payload.user?.email || signupEmail.trim(),
        emailSent: Boolean(payload.emailSent),
        emailError: payload.emailError ?? null,
        devVerifyUrl: payload.verificationUrl,
        persistedToD1: Boolean(payload.persistedToD1),
      });
      setResendCooldown(30);
    } catch {
      setErrorMessage(
        "Unable to reach the server right now. Please try again.",
      );
    } finally {
      setIsSignupSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    if (!signupVerificationState || resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setResendNotice(null);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: signupVerificationState.email }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        emailError?: string | null;
        verificationUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error || "Could not resend verification email.",
        );
      } else {
        setSignupVerificationState((prev) =>
          prev
            ? {
                ...prev,
                emailSent: Boolean(payload.emailSent),
                emailError: payload.emailError ?? null,
                devVerifyUrl: payload.verificationUrl ?? prev.devVerifyUrl,
              }
            : null,
        );
        setResendNotice(
          payload.emailSent
            ? "Fresh verification email sent!"
            : payload.emailError ||
                "Resend could not deliver to this recipient.",
        );
        setResendCooldown(30);
      }
    } catch {
      setErrorMessage("Network error while resending email.");
    } finally {
      setIsResending(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusBanner(null);
    setResetEmailError(null);

    const targetEmail = resetEmail.trim();
    if (!targetEmail.includes("@")) {
      setErrorMessage("Enter a valid email address to receive a reset code.");
      return;
    }

    setIsResetSubmitting(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        emailMasked?: string;
        emailSent?: boolean;
        emailError?: string | null;
        devOtp?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error || "Could not send password reset code.",
        );
        return;
      }

      setResetEmailMasked(payload.emailMasked || targetEmail);
      setResetDevOtp(payload.devOtp ?? null);
      setResetEmailError(
        payload.emailSent ? null : payload.emailError ?? null,
      );
      setResetStep("verify");
      setResetOtp("");
      setResetResendCooldown(30);
    } catch {
      setErrorMessage("Network error while requesting a reset code.");
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleVerifyResetOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusBanner(null);

    const cleanCode = resetOtp.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setErrorMessage("Enter the 6-digit reset code sent to your email.");
      return;
    }

    setIsResetSubmitting(true);
    try {
      const response = await fetch("/api/auth/verify-reset-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail.trim(),
          otp: cleanCode,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        resetToken?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.resetToken) {
        setErrorMessage(
          payload.error || "Invalid or expired reset code.",
        );
        return;
      }

      setResetToken(payload.resetToken);
      setResetNewPassword("");
      setResetStep("password");
    } catch {
      setErrorMessage("Network error while verifying your reset code.");
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusBanner(null);

    if (!resetToken) {
      setResetStep("request");
      setErrorMessage("Your reset session expired. Please request a new code.");
      return;
    }
    if (!isResetPasswordValid) {
      setErrorMessage("Your new password must be at least 8 characters.");
      return;
    }

    setIsResetSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resetToken,
          newPassword: resetNewPassword,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(payload.error || "Could not reset your password.");
        return;
      }

      setLoginIdentifier(resetEmail.trim());
      setLoginPassword("");
      setMode("login");
      setResetStep("request");
      setResetOtp("");
      setResetToken(null);
      setResetNewPassword("");
      setResetDevOtp(null);
      setResetEmailError(null);
      setStatusBanner(
        payload.message ||
          "Password updated successfully. Please sign in with your new password.",
      );
    } catch {
      setErrorMessage("Network error while resetting your password.");
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleResendResetOtp = async () => {
    if (resetResendCooldown > 0 || isResetSubmitting) return;
    setErrorMessage(null);
    setIsResetSubmitting(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail.trim() }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        emailSent?: boolean;
        emailError?: string | null;
        devOtp?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok) {
        setErrorMessage(payload.error || "Could not resend reset code.");
        return;
      }
      setResetDevOtp(payload.devOtp ?? null);
      setResetEmailError(
        payload.emailSent ? null : payload.emailError ?? null,
      );
      setResetOtp("");
      setResetResendCooldown(30);
      setStatusBanner(
        payload.emailSent
          ? "A new 6-digit password reset code was sent."
          : payload.emailError || "Could not deliver via Resend sandbox.",
      );
    } catch {
      setErrorMessage("Network error while resending reset code.");
    } finally {
      setIsResetSubmitting(false);
    }
  };

  const handleShowcaseAdd = () => {
    addItemToCart({
      product: showcaseProduct,
      size: showcaseProduct.sizes[0] || "M",
      color: showcaseProduct.colors[0] || "Natural Ecru",
      quantity: 1,
    });
    setShowcaseAdded(true);
    window.setTimeout(() => {
      setShowcaseAdded(false);
    }, 1600);
  };

  return (
    <main className="grid min-h-dvh w-full grid-cols-1 bg-surface lg:grid-cols-2">
      {/* Left Column: Header + Auth Form + Bottom Mode Bars */}
      <div className="flex flex-col justify-between px-6 py-7 sm:px-12 sm:py-9 lg:px-16 lg:py-10 xl:px-24">
          {/* Top Bar: Logo + Bag Summary */}
          <header className="flex items-center justify-between gap-4">
            <Link
              href="/"
              aria-label="D smocks home"
              className="inline-flex items-center transition-opacity duration-150 hover:opacity-85"
            >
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
              href="/cart"
              className="inline-flex items-center gap-1.5 font-mono text-[13px] font-medium text-[#141820] transition-colors duration-150 ease-[var(--ease-out)] hover:text-primary"
            >
              <span>
                {formatAmount(cartSummary.total)} ({cartSummary.count}{" "}
                {cartSummary.count === 1 ? "item" : "items"})
              </span>
              <OutlineBagSmallIcon className="size-[18px]" />
            </Link>
          </header>

          {/* Center Auth Form */}
          <div className="mx-auto my-auto w-full max-w-[430px] py-8 sm:py-10">
            {statusBanner && (
              <div
                role="status"
                className="mb-5 rounded-[3px] border border-[#34a874]/45 bg-[#eefaf4] px-3.5 py-2.5 text-[12.5px] font-medium text-[#1c754b]"
              >
                {statusBanner}
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mb-5 rounded-[3px] border border-[#d9383a]/35 bg-[#fef2f2] px-3.5 py-2.5 text-[12.5px] font-medium text-[#b91c1c]"
              >
                {errorMessage}
              </div>
            )}

            {/* MODE 1B: ADMIN 2FA EMAIL OTP VERIFICATION */}
            {mode === "login" && adminOtpChallenge && (
              <div>
                <span className="inline-flex size-11 items-center justify-center rounded-[3px] border border-primary/25 bg-primary/[0.08] text-primary">
                  <MdOutlineShield className="size-6" />
                </span>

                <p className="mt-4 font-mono text-[10.5px] font-semibold tracking-[0.12em] text-primary uppercase">
                  Admin Two-Factor Verification
                </p>
                <h1 className="mt-1 text-[21px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[23px]">
                  Enter verification code
                </h1>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c6574]">
                  {adminOtpChallenge.emailSent ? (
                    <>
                      We sent a 6-digit security code via Resend to{" "}
                      <span className="font-mono font-semibold text-[#141820]">
                        {adminOtpChallenge.emailMasked}
                      </span>
                      . It expires in 10 minutes.
                    </>
                  ) : (
                    <>
                      A 6-digit admin verification code was generated for{" "}
                      <span className="font-mono font-semibold text-[#141820]">
                        {adminOtpChallenge.emailMasked}
                      </span>
                      .
                    </>
                  )}
                </p>

                {!adminOtpChallenge.emailSent && (
                  <div className="mt-4 rounded-[3px] border border-[#f5d08a] bg-[#fffbeb] px-3.5 py-2.5 text-[12px] text-[#92400e]">
                    <p className="font-semibold">Resend delivery note</p>
                    <p className="mt-0.5 leading-relaxed">
                      {adminOtpChallenge.emailError ||
                        "Resend sandbox only sends to your verified account email."}
                    </p>
                    {adminOtpChallenge.devOtp && (
                      <p className="mt-1.5 font-mono text-[12px] font-semibold text-[#141820]">
                        Dev OTP code:{" "}
                        <span className="rounded-[2px] bg-white px-1.5 py-0.5 tracking-[0.16em] text-primary">
                          {adminOtpChallenge.devOtp}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleVerifyAdminOtpSubmit}
                  noValidate
                  className="mt-6 flex flex-col gap-5"
                >
                  <div>
                    <label className="mb-2 block text-[12.5px] font-medium text-[#3d4750]">
                      6-digit code
                    </label>
                    <OtpInput
                      value={adminOtpCode}
                      onChange={setAdminOtpCode}
                      autoFocus
                      disabled={isVerifyingAdminOtp}
                      hasError={Boolean(errorMessage)}
                      ariaLabelPrefix="Admin OTP digit"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isVerifyingAdminOtp ||
                      adminOtpCode.replace(/\D/g, "").length !== 6
                    }
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isVerifyingAdminOtp
                      ? "Verifying code..."
                      : "Verify & sign in"}
                  </button>

                  <div className="flex items-center justify-between gap-3 text-[12.5px]">
                    <button
                      type="button"
                      disabled={adminOtpCooldown > 0 || isResendingAdminOtp}
                      onClick={handleResendAdminOtp}
                      className="cursor-pointer font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-[#8c95a4] disabled:no-underline"
                    >
                      {isResendingAdminOtp
                        ? "Sending code..."
                        : adminOtpCooldown > 0
                          ? `Resend code (${adminOtpCooldown}s)`
                          : "Resend code"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAdminOtpChallenge(null);
                        setAdminOtpCode("");
                        setErrorMessage(null);
                        setStatusBanner(null);
                      }}
                      className="cursor-pointer font-medium text-[#4a5260] hover:text-primary hover:underline"
                    >
                      &larr; Use another account
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* MODE 1: LOGIN (SIGN IN) */}
            {mode === "login" && !adminOtpChallenge && (
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Sign in to your account
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Track orders, manage delivery details, and access member
                  checkout.
                </p>

                <form
                  onSubmit={handleLoginSubmit}
                  noValidate
                  className="mt-6 flex flex-col gap-4"
                >
                  {/* Email address or phone number */}
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      Email address or phone number
                    </label>
                    <div className="relative">
                      <MdMailOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="login-identifier"
                        type="text"
                        autoComplete="username"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        placeholder="Please enter your email address or phone number"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Password + Forgot password? link + Show/Hide toggle */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-password"
                        className="text-[12.5px] font-medium text-[#3d4750]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(
                            loginIdentifier.includes("@")
                            ? loginIdentifier
                            : "",
                          );
                          switchMode("forgot");
                        }}
                        className="cursor-pointer text-[12px] font-medium text-primary transition-opacity duration-150 hover:underline hover:opacity-85"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div className="relative">
                      <MdLockOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={
                          showLoginPassword ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7c8594] transition-colors duration-150 hover:text-[#141820]"
                      >
                        {showLoginPassword ? (
                          <MdOutlineVisibilityOff className="size-[18px]" />
                        ) : (
                          <MdOutlineVisibility className="size-[18px]" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Primary Sign In CTA */}
                  <button
                    type="submit"
                    disabled={isLoginSubmitting}
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isLoginSubmitting ? "Signing in..." : "Sign in"}
                  </button>
                </form>

                <p className="mt-5 text-center text-[13px] text-muted-foreground">
                  New to D smocks?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="cursor-pointer font-semibold text-primary hover:underline"
                  >
                    Create account
                  </button>
                </p>
              </div>
            )}

            {/* MODE 2: SIGN UP (CREATE ACCOUNT) */}
            {mode === "signup" && signupVerificationState && (
              <div>
                <span className="inline-flex size-11 items-center justify-center rounded-[3px] border border-[#bbf7d0] bg-[#eefaf4] text-[#15803d]">
                  <MdOutlineMarkEmailRead className="size-6" />
                </span>

                <h1 className="mt-4 text-[21px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[23px]">
                  Verify your email address
                </h1>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5c6574]">
                  Welcome,{" "}
                  <strong className="font-semibold text-[#141820]">
                    {signupVerificationState.fullName.split(" ")[0]}
                  </strong>
                  . Your account has been created
                  {signupVerificationState.persistedToD1
                    ? " in Cloudflare D1"
                    : ""}
                  .{" "}
                  {signupVerificationState.emailSent ? (
                    <>
                      We sent a verification link via Resend to{" "}
                      <span className="font-mono font-semibold text-[#141820]">
                        {signupVerificationState.email}
                      </span>
                      .
                    </>
                  ) : (
                    <>
                      We attempted to send a verification email to{" "}
                      <span className="font-mono font-semibold text-[#141820]">
                        {signupVerificationState.email}
                      </span>
                      .
                    </>
                  )}
                </p>

                {signupVerificationState.emailSent ? (
                  <div className="mt-5 flex items-start gap-2.5 rounded-[3px] border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-3 text-[12.5px] text-[#15803d]">
                    <MdCheckCircle className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Open the email from <strong>D smocks</strong> and click{" "}
                      <strong>Verify Email Address</strong> to activate your
                      account. The link expires in 24 hours.
                    </span>
                  </div>
                ) : (
                  <div className="mt-5 rounded-[3px] border border-[#f5d08a] bg-[#fffbeb] px-3.5 py-3 text-[12.5px] text-[#92400e]">
                    <p className="font-semibold">
                      Resend delivery note
                    </p>
                    <p className="mt-1 leading-relaxed">
                      {signupVerificationState.emailError ||
                        "In Resend test mode, emails can only be sent to your verified Resend account email until a custom domain is verified."}
                    </p>
                    {signupVerificationState.devVerifyUrl && (
                      <Link
                        href={signupVerificationState.devVerifyUrl}
                        className="mt-2 inline-flex items-center gap-1 font-mono text-[11.5px] font-semibold text-primary underline"
                      >
                        <span>Verify account now (dev link)</span>
                        <MdArrowForward className="size-3.5" />
                      </Link>
                    )}
                  </div>
                )}

                {resendNotice && (
                  <p className="mt-3 font-mono text-[11.5px] font-medium text-primary">
                    {resendNotice}
                  </p>
                )}

                <div className="mt-6 flex flex-col gap-2.5">
                  <Link
                    href="/shop"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    <span>Continue to Storefront</span>
                    <MdArrowForward className="size-4" />
                  </Link>

                  <button
                    type="button"
                    disabled={resendCooldown > 0 || isResending}
                    onClick={handleResendVerification}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] border border-[#d6dce6] bg-surface text-[13px] font-medium text-[#141820] transition-colors hover:border-primary/60 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isResending
                      ? "Resending email..."
                      : resendCooldown > 0
                        ? `Resend verification email (${resendCooldown}s)`
                        : "Resend verification email"}
                  </button>

                  {getSafeNextPath() && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextPath = getSafeNextPath() || "/checkout";
                        router.push(nextPath);
                        router.refresh();
                      }}
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-primary text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
                    >
                      <span>
                        {getSafeNextPath() === "/checkout"
                          ? "Continue to Checkout"
                          : "Continue"}
                      </span>
                      <MdArrowForward className="size-4" />
                    </button>
                  )}
                </div>

                <p className="mt-5 text-center text-[13px] text-muted-foreground">
                  Wrong email?{" "}
                  <button
                    type="button"
                    onClick={() => setSignupVerificationState(null)}
                    className="cursor-pointer font-semibold text-primary hover:underline"
                  >
                    Edit sign up details
                  </button>
                </p>
              </div>
            )}

            {mode === "signup" && !signupVerificationState && (
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Create your D smocks account
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Save your sizing preferences and receive dispatch updates.
                </p>

                <form
                  onSubmit={handleSignupSubmit}
                  noValidate
                  className="mt-5 flex flex-col gap-3.5"
                >
                  {/* 1. Single unified Full name field */}
                  <div>
                    <label
                      htmlFor="signup-fullname"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <MdPersonOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="signup-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Kwame Mensah"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 2. Email address */}
                  <div>
                    <label
                      htmlFor="signup-email"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <MdMailOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="hello@dsmocks.com"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 3. Phone number */}
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="signup-phone"
                        className="text-[12.5px] font-medium text-[#3d4750]"
                      >
                        Phone number
                      </label>
                    </div>
                    <div className="relative">
                      <MdPhone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="signup-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={signupPhone}
                        onChange={(e) => setSignupPhone(e.target.value)}
                        placeholder="020 000 0000"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* 4. Password with show/hide toggle & 8-char requirement (no Confirm Password friction) */}
                  <div>
                    <label
                      htmlFor="signup-password"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <MdLockOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="signup-password"
                        type={showSignupPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Create a password"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={
                          showSignupPassword ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7c8594] transition-colors duration-150 hover:text-[#141820]"
                      >
                        {showSignupPassword ? (
                          <MdOutlineVisibilityOff className="size-[18px]" />
                        ) : (
                          <MdOutlineVisibility className="size-[18px]" />
                        )}
                      </button>
                    </div>

                    <p
                      className={`mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] ${
                        isPasswordValid
                          ? "font-medium text-[#1f8b58]"
                          : "text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`inline-flex size-3.5 items-center justify-center rounded-[2px] ${
                          isPasswordValid
                            ? "bg-[#1f8b58] text-white"
                            : "border border-[#cfd6e2]"
                        }`}
                      >
                        {isPasswordValid && <MdCheck className="size-2.5" />}
                      </span>
                      <span>At least 8 characters</span>
                    </p>
                  </div>

                  {/* Primary Create Account CTA */}
                  <button
                    type="submit"
                    disabled={isSignupSubmitting}
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isSignupSubmitting
                      ? "Creating account..."
                      : "Create account"}
                  </button>
                </form>

                <p className="mt-4 text-center text-[13px] text-muted-foreground">
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="cursor-pointer font-semibold text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              </div>
            )}

            {/* MODE 3: FORGOT / RESET PASSWORD (3-STEP OTP FLOW) */}
            {mode === "forgot" && (
              <div className="mb-5 flex items-center gap-2 font-mono text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                {(
                  [
                    { id: "request", label: "1. Email" },
                    { id: "verify", label: "2. Verify OTP" },
                    { id: "password", label: "3. New Password" },
                  ] as const
                ).map((step, idx) => {
                  const order = { request: 0, verify: 1, password: 2 };
                  const currentOrder = order[resetStep];
                  const isActive = step.id === resetStep;
                  const isDone = idx < currentOrder;
                  return (
                    <div key={step.id} className="flex flex-1 flex-col gap-1.5">
                      <span
                        className={
                          isActive
                            ? "text-primary"
                            : isDone
                              ? "text-[#15803d]"
                              : "text-[#9aa3b2]"
                        }
                      >
                        {step.label}
                      </span>
                      <span
                        className={`h-[3px] w-full rounded-[2px] ${
                          isActive
                            ? "bg-primary"
                            : isDone
                              ? "bg-[#15803d]"
                              : "bg-[#e3e7ef]"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {mode === "forgot" && resetStep === "request" && (
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Reset your password
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Enter your account email and we&apos;ll send a 6-digit
                  one-time reset code via Resend.
                </p>

                <form
                  onSubmit={handleForgotSubmit}
                  noValidate
                  className="mt-6 flex flex-col gap-4"
                >
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      Email address
                    </label>
                    <div className="relative">
                      <MdMailOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="reset-email"
                        type="email"
                        autoComplete="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="hello@dsmocks.com"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isResetSubmitting}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isResetSubmitting ? "Sending code..." : "Send reset code"}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="mt-1 cursor-pointer text-center text-[13px] font-medium text-[#4a5260] hover:text-primary hover:underline"
                  >
                    &larr; Back to sign in
                  </button>
                </form>
              </div>
            )}

            {mode === "forgot" && resetStep === "verify" && (
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Enter verification code
                </h1>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5c6574]">
                  We sent a 6-digit reset code to{" "}
                  <span className="font-mono font-semibold text-[#141820]">
                    {resetEmailMasked || resetEmail}
                  </span>
                  . Verify the code to continue to your new password.
                </p>

                {resetEmailError && (
                  <div className="mt-4 rounded-[3px] border border-[#f5d08a] bg-[#fffbeb] px-3.5 py-2.5 text-[12px] text-[#92400e]">
                    <p className="font-semibold">Resend delivery note</p>
                    <p className="mt-0.5 leading-relaxed">{resetEmailError}</p>
                    {resetDevOtp && (
                      <p className="mt-1.5 font-mono text-[12px] font-semibold text-[#141820]">
                        Dev reset OTP:{" "}
                        <span className="rounded-[2px] bg-white px-1.5 py-0.5 tracking-[0.16em] text-primary">
                          {resetDevOtp}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleVerifyResetOtpSubmit}
                  noValidate
                  className="mt-6 flex flex-col gap-5"
                >
                  <div>
                    <label className="mb-2 block text-[12.5px] font-medium text-[#3d4750]">
                      6-digit reset code
                    </label>
                    <OtpInput
                      value={resetOtp}
                      onChange={setResetOtp}
                      autoFocus
                      disabled={isResetSubmitting}
                      hasError={Boolean(errorMessage)}
                      ariaLabelPrefix="Password reset code digit"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      isResetSubmitting ||
                      resetOtp.replace(/\D/g, "").length !== 6
                    }
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isResetSubmitting ? "Verifying code..." : "Verify code"}
                  </button>

                  <div className="flex items-center justify-between gap-3 text-[12.5px]">
                    <button
                      type="button"
                      disabled={resetResendCooldown > 0 || isResetSubmitting}
                      onClick={handleResendResetOtp}
                      className="cursor-pointer font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-[#8c95a4] disabled:no-underline"
                    >
                      {resetResendCooldown > 0
                        ? `Resend code (${resetResendCooldown}s)`
                        : "Resend code"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetStep("request");
                        setResetOtp("");
                        setErrorMessage(null);
                      }}
                      className="cursor-pointer font-medium text-[#4a5260] hover:text-primary hover:underline"
                    >
                      &larr; Change email
                    </button>
                  </div>
                </form>
              </div>
            )}

            {mode === "forgot" && resetStep === "password" && (
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-[3px] border border-[#bbf7d0] bg-[#eefaf4] text-[#15803d]">
                  <MdCheckCircle className="size-5.5" />
                </span>

                <h1 className="mt-3.5 text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Create a new password
                </h1>
                <p className="mt-1 text-[13px] leading-relaxed text-[#5c6574]">
                  Code verified for{" "}
                  <span className="font-mono font-semibold text-[#141820]">
                    {resetEmailMasked || resetEmail}
                  </span>
                  . Choose a new password to secure your account.
                </p>

                <form
                  onSubmit={handleResetPasswordSubmit}
                  noValidate
                  className="mt-6 flex flex-col gap-5"
                >
                  <div>
                    <label
                      htmlFor="reset-new-password"
                      className="mb-1.5 block text-[12.5px] font-medium text-[#3d4750]"
                    >
                      New password
                    </label>
                    <div className="relative">
                      <MdLockOutline className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7c8594]" />
                      <input
                        id="reset-new-password"
                        type={showResetPassword ? "text" : "password"}
                        autoComplete="new-password"
                        autoFocus
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="Enter your new password"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword((prev) => !prev)}
                        aria-label={
                          showResetPassword ? "Hide password" : "Show password"
                        }
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#7c8594] transition-colors duration-150 hover:text-[#141820]"
                      >
                        {showResetPassword ? (
                          <MdOutlineVisibilityOff className="size-[18px]" />
                        ) : (
                          <MdOutlineVisibility className="size-[18px]" />
                        )}
                      </button>
                    </div>

                    <p
                      className={`mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] ${
                        isResetPasswordValid
                          ? "font-medium text-[#1f8b58]"
                          : "text-muted-foreground"
                      }`}
                    >
                      <span
                        className={`inline-flex size-3.5 items-center justify-center rounded-[2px] ${
                          isResetPasswordValid
                            ? "bg-[#1f8b58] text-white"
                            : "border border-[#cfd6e2]"
                        }`}
                      >
                        {isResetPasswordValid && (
                          <MdCheck className="size-2.5" />
                        )}
                      </span>
                      <span>At least 8 characters</span>
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isResetSubmitting || !isResetPasswordValid}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    {isResetSubmitting
                      ? "Updating password..."
                      : "Save new password"}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="cursor-pointer text-center text-[13px] font-medium text-[#4a5260] hover:text-primary hover:underline"
                  >
                    &larr; Cancel and return to sign in
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Bottom Segmented Mode Indicator Bars (Untitled UI Split-Card Motif) */}
          <div
            role="tablist"
            aria-label="Account mode"
            className="mx-auto grid w-full max-w-[430px] grid-cols-2 gap-3 pt-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login" || mode === "forgot"}
              onClick={() => switchMode("login")}
              className="group flex cursor-pointer flex-col items-start gap-2 text-left focus-visible:outline-none"
            >
              <span
                className={`text-[12px] font-semibold transition-colors duration-150 ${
                  mode === "login" || mode === "forgot"
                    ? "text-[#141820]"
                    : "text-[#9aa3b2] group-hover:text-foreground"
                }`}
              >
                Sign In
              </span>
              <span
                className={`h-[5px] w-full rounded-[2px] transition-colors duration-150 ${
                  mode === "login" || mode === "forgot"
                    ? "bg-primary"
                    : "bg-[#e3e7ef]"
                }`}
              />
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => switchMode("signup")}
              className="group flex cursor-pointer flex-col items-start gap-2 text-left focus-visible:outline-none"
            >
              <span
                className={`text-[12px] font-semibold transition-colors duration-150 ${
                  mode === "signup"
                    ? "text-[#141820]"
                    : "text-[#9aa3b2] group-hover:text-foreground"
                }`}
              >
                Create Account
              </span>
              <span
                className={`h-[5px] w-full rounded-[2px] transition-colors duration-150 ${
                  mode === "signup" ? "bg-primary" : "bg-[#e3e7ef]"
                }`}
              />
            </button>
          </div>
        </div>

      {/* Right Column: Full-Height Editorial Garment Showcase Panel */}
      <div className="p-4 pt-0 sm:p-6 sm:pt-0 lg:p-4">
        <div className="relative flex h-full min-h-[440px] w-full flex-col justify-end overflow-hidden rounded-[4px] bg-[#e6e4e0]">
          <Image
            src={showcaseProduct.image}
            alt={showcaseProduct.title}
            width={1024}
            height={1024}
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 50vw"
            unoptimized={
              showcaseProduct.image.startsWith("blob:") ||
              showcaseProduct.image.startsWith("/api/media/")
            }
            className="absolute inset-0 h-full w-full object-cover object-[50%_18%]"
          />

          {/* Bottom Readability Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-[#141820]/80 via-[#141820]/35 to-transparent"
          />

          {/* Bottom Featured Garment Overlay */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8 lg:p-10">
            <div className="flex max-w-[65%] flex-col text-white">
              <Link
                href={`/shop/${showcaseSlug}`}
                className="text-[19px] font-semibold tracking-[-0.015em] transition-opacity duration-150 hover:opacity-85 sm:text-[22px]"
              >
                {showcaseProduct.title}
              </Link>
              <span className="mt-1 font-mono text-[14px] font-medium text-white/95">
                {formatPrice(showcaseProduct.price)}
              </span>
              <span className="mt-1 line-clamp-2 text-[13px] text-white/85">
                {showcaseProduct.description}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <button
                type="button"
                onClick={handleShowcaseAdd}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-white/60 bg-white/15 px-4 text-[12.5px] font-medium text-white backdrop-blur-md transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-white/25"
              >
                {showcaseAdded ? (
                  <>
                    <MdCheck className="size-4" />
                    <span>Added to bag</span>
                  </>
                ) : (
                  <>
                    <MdAdd className="size-4" />
                    <span>Add to cart</span>
                  </>
                )}
              </button>

              <div
                aria-label={`Rated ${showcaseProduct.rating} out of 5 stars`}
                className="mt-2.5 flex items-center gap-1 text-white"
              >
                {Array.from({ length: 5 }, (_, idx) => (
                  <MdStar
                    key={idx}
                    className={`size-3.5 ${
                      idx < showcaseProduct.rating
                        ? "text-white"
                        : "text-white/35"
                    }`}
                  />
                ))}
              </div>

              <Link
                href={`/shop/${showcaseSlug}`}
                className="mt-1 text-[12px] font-medium text-white/90 underline underline-offset-3 transition-colors duration-150 hover:text-white"
              >
                {showcaseProduct.reviewCount ?? 46} reviews
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
