"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  MdAdd,
  MdCheck,
  MdMailOutline,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
  MdStar,
} from "react-icons/md";

type AuthMode = "login" | "signup" | "forgot";

interface AuthViewProps {
  initialMode?: "login" | "signup";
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

function GoogleLogoIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.58-1.14 2.92-2.4 3.82v3.18h3.88c2.27-2.09 3.54-5.17 3.54-9.24Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.18c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.28C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.11A7.24 7.24 0 0 1 4.9 12c0-.73.13-1.45.38-2.11V6.61H1.29A11.99 11.99 0 0 0 0 12c0 1.92.46 3.74 1.29 5.39l3.99-3.28Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.61l3.99 3.28c.95-2.85 3.6-4.96 6.72-4.96Z"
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

  // Forgot password field
  const [resetEmail, setResetEmail] = useState("");

  // Interactive feedback states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [showcaseAdded, setShowcaseAdded] = useState(false);

  const isPasswordValid = signupPassword.length >= 8;

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setStatusBanner(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!loginIdentifier.trim()) {
      setErrorMessage("Please enter your email address or phone number.");
      return;
    }
    if (!loginPassword) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setStatusBanner("Signed in successfully — redirecting to storefront...");
    window.setTimeout(() => {
      router.push("/shop");
    }, 900);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim()) {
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

    const firstNameGreeting = fullName.trim().split(" ")[0];
    setStatusBanner(
      `Welcome, ${firstNameGreeting}! Your D smocks account is ready.`,
    );
    window.setTimeout(() => {
      router.push("/shop");
    }, 1000);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!resetEmail.trim().includes("@")) {
      setErrorMessage("Enter a valid email address to receive a reset link.");
      return;
    }

    setStatusBanner(`Password reset link sent to ${resetEmail.trim()}.`);
  };

  const handleGoogleContinue = () => {
    setErrorMessage(null);
    setStatusBanner("Continuing with Google — redirecting...");
    window.setTimeout(() => {
      router.push("/shop");
    }, 900);
  };

  const handleShowcaseAdd = () => {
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
                src="/imgs/logo2.png"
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
              <span>£173.88(2items)</span>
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

            {/* MODE 1: LOGIN (SIGN IN) */}
            {mode === "login" && (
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
                        placeholder="hello@dsmocks.com or +233 24 123 4567"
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
                      <input
                        id="login-password"
                        type={showLoginPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-3.5 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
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
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    Sign in
                  </button>

                  {/* Divider */}
                  <div className="relative my-0.5 flex items-center">
                    <div className="flex-1 border-t border-[#e5e9f0]" />
                    <span className="px-3 font-mono text-[11px] text-muted-foreground uppercase">
                      or
                    </span>
                    <div className="flex-1 border-t border-[#e5e9f0]" />
                  </div>

                  {/* Continue with Google */}
                  <button
                    type="button"
                    onClick={handleGoogleContinue}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[3px] border border-[#d6dce6] bg-surface text-[13.5px] font-medium text-[#141820] transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background/60"
                  >
                    <GoogleLogoIcon className="size-[18px]" />
                    <span>Continue with Google</span>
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
            {mode === "signup" && (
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
                    <input
                      id="signup-fullname"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Kwame Mensah"
                      className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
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

                  {/* 3. Phone number (optional at sign-up) */}
                  <div>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <label
                        htmlFor="signup-phone"
                        className="text-[12.5px] font-medium text-[#3d4750]"
                      >
                        Phone number
                      </label>
                      <span className="text-[11.5px] text-muted-foreground">
                        Optional &middot; WhatsApp &amp; delivery updates
                      </span>
                    </div>
                    <input
                      id="signup-phone"
                      type="tel"
                      autoComplete="tel"
                      value={signupPhone}
                      onChange={(e) => setSignupPhone(e.target.value)}
                      placeholder="+233 24 123 4567"
                      className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface px-3.5 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                    />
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
                      <input
                        id="signup-password"
                        type={showSignupPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="Create a password"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-10 pl-3.5 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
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
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    Create account
                  </button>

                  {/* Divider */}
                  <div className="relative my-0.5 flex items-center">
                    <div className="flex-1 border-t border-[#e5e9f0]" />
                    <span className="px-3 font-mono text-[11px] text-muted-foreground uppercase">
                      or
                    </span>
                    <div className="flex-1 border-t border-[#e5e9f0]" />
                  </div>

                  {/* Continue with Google */}
                  <button
                    type="button"
                    onClick={handleGoogleContinue}
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[3px] border border-[#d6dce6] bg-surface text-[13.5px] font-medium text-[#141820] transition-[transform,border-color,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background/60"
                  >
                    <GoogleLogoIcon className="size-[18px]" />
                    <span>Continue with Google</span>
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

            {/* MODE 3: FORGOT PASSWORD */}
            {mode === "forgot" && (
              <div>
                <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[22px]">
                  Reset your password
                </h1>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  Enter your account email and we&apos;ll send a secure reset
                  link.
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
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="hello@dsmocks.com"
                        className="h-11 w-full rounded-[3px] border border-[#d6dce6] bg-surface pr-3.5 pl-10 text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary text-[13.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.99] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                  >
                    Send reset link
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
            src="/imgs/products/p-2.jpg"
            alt="Embroidered Ecru Smock"
            width={1024}
            height={1024}
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="absolute inset-0 h-full w-full object-cover object-[50%_18%]"
          />

          {/* Bottom Readability Gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-[#141820]/80 via-[#141820]/35 to-transparent"
          />

          {/* Bottom Featured Garment Overlay */}
          <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8 lg:p-10">
            <div className="flex flex-col text-white">
              <Link
                href="/shop/p-2"
                className="text-[19px] font-semibold tracking-[-0.015em] transition-opacity duration-150 hover:opacity-85 sm:text-[22px]"
              >
                Embroidered Ecru Smock
              </Link>
              <span className="mt-1 font-mono text-[14px] font-medium text-white/95">
                £56.89
              </span>
              <span className="mt-1 text-[13px] text-white/85">
                100% hand-loomed strip cotton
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
                aria-label="Rated 5 out of 5 stars"
                className="mt-2.5 flex items-center gap-1 text-white"
              >
                {Array.from({ length: 5 }, (_, idx) => (
                  <MdStar key={idx} className="size-3.5" />
                ))}
              </div>

              <Link
                href="/shop/p-2"
                className="mt-1 text-[12px] font-medium text-white/90 underline underline-offset-3 transition-colors duration-150 hover:text-white"
              >
                46 reviews
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
