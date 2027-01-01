"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  MdAdminPanelSettings,
  MdClose,
  MdFavoriteBorder,
  MdKeyboardArrowDown,
  MdLogout,
  MdMenu,
  MdOutlineLocalShipping,
  MdOutlineMarkEmailUnread,
  MdPerson,
  MdShoppingCart,
} from "react-icons/md";
import { useLanguage } from "@/components/language-provider";
import { NavbarSearch } from "@/components/navbar-search";
import {
  getCartServerSnapshot,
  isItemInCart,
  loadCartItems,
  setCartSyncUser,
  subscribeCartStore,
  syncCartWithSession,
} from "@/data/cart-store";

function OutlineBagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.2 7.5H17.8L18.8 20H5.2L6.2 7.5Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 7.5V6C9 4.34 10.34 3 12 3C13.66 3 15 4.34 15 6V7.5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface NavbarAuthUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  emailVerified: boolean;
  avatarUrl: string;
}

function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const NAV_LINKS = [
  { label: "Woman", href: "/shop?category=women", code: "01" },
  { label: "Men", href: "/shop?category=men", code: "02" },
  { label: "Children", href: "/shop?category=children", code: "03" },
] as const;

type NavLinkLabel = (typeof NAV_LINKS)[number]["label"];

function resolveActiveNavCategory(
  pathname: string,
  rawCategory: string | null,
): NavLinkLabel | null {
  if (pathname !== "/shop" || !rawCategory) return null;
  const normalized = rawCategory.trim().toLowerCase();
  if (
    normalized === "women" ||
    normalized === "woman" ||
    normalized === "women's atelier"
  ) {
    return "Woman";
  }
  if (
    normalized === "men" ||
    normalized === "man" ||
    normalized === "men's smocks"
  ) {
    return "Men";
  }
  if (
    normalized === "children" ||
    normalized === "child" ||
    normalized === "kids" ||
    normalized === "children & family"
  ) {
    return "Children";
  }
  return null;
}

function ActiveCategoryTracker({
  onChange,
}: {
  onChange: (category: NavLinkLabel | null) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");

  useEffect(() => {
    onChange(resolveActiveNavCategory(pathname, categoryParam));
  }, [pathname, categoryParam, onChange]);

  return null;
}

export function Navbar() {
  const { t } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [activeCategory, setActiveCategory] = useState<NavLinkLabel | null>(
    null,
  );
  const navLabels: Record<NavLinkLabel, string> = {
    Woman: t.nav.woman,
    Men: t.nav.men,
    Children: t.nav.children,
  };
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<NavbarAuthUser | null>(null);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountCloseTimerRef = useRef<number | null>(null);

  const openAccountMenu = () => {
    if (accountCloseTimerRef.current !== null) {
      window.clearTimeout(accountCloseTimerRef.current);
      accountCloseTimerRef.current = null;
    }
    setIsAccountMenuOpen(true);
  };

  const scheduleCloseAccountMenu = () => {
    if (accountCloseTimerRef.current !== null) {
      window.clearTimeout(accountCloseTimerRef.current);
    }
    accountCloseTimerRef.current = window.setTimeout(() => {
      setIsAccountMenuOpen(false);
      accountCloseTimerRef.current = null;
    }, 140);
  };

  useEffect(() => {
    return () => {
      if (accountCloseTimerRef.current !== null) {
        window.clearTimeout(accountCloseTimerRef.current);
      }
    };
  }, []);

  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const cartCount = useMemo(
    () =>
      cartItems
        .filter(isItemInCart)
        .reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );
  const wishlistCount = useMemo(
    () => cartItems.filter((item) => item.saved).length,
    [cartItems],
  );

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: { authenticated?: boolean; user?: NavbarAuthUser | null } | null,
        ) => {
          if (cancelled) return;
          const nextUser =
            payload?.authenticated && payload.user ? payload.user : null;
          setCurrentUser(nextUser);
          void syncCartWithSession(nextUser ? nextUser.id : null);
        },
      )
      .catch(() => {
        if (!cancelled) setCurrentUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!isAccountMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setIsAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAccountMenuOpen]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network issues and clear local view state
    } finally {
      setCartSyncUser(null);
      setCurrentUser(null);
      setIsAccountMenuOpen(false);
      setIsDrawerOpen(false);
      setIsSigningOut(false);
      router.refresh();
    }
  };

  const firstName =
    currentUser?.fullName.trim().split(/\s+/)[0] || "Account";
  const userInitials = currentUser
    ? getUserInitials(currentUser.fullName)
    : "DS";

  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  return (
    <>
      <Suspense fallback={null}>
        <ActiveCategoryTracker onChange={setActiveCategory} />
      </Suspense>
      <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-24 w-full max-w-[1440px] items-center justify-between gap-4 px-6 sm:px-10 lg:px-16">
          {/* Left: Hamburger Menu + Brand */}
          <div className="flex items-center gap-6 lg:gap-7">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={isDrawerOpen}
              className="-ml-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-icon-muted transition-colors hover:bg-surface hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
            >
              <MdMenu className="size-[22px]" />
            </button>

            <Link
              href="/"
              onClick={() => setActiveCategory(null)}
              aria-label="D smocks home"
              className="inline-flex shrink-0 items-center transition-opacity hover:opacity-85"
            >
              <Image
                src="/imgs/logo-v2.png"
                alt="D smocks"
                width={1532}
                    height={320}
                loading="eager"
                className="h-8 w-auto object-contain sm:h-8"
              />
            </Link>
          </div>

          {/* Center-Left: Category Links */}
          <nav
            aria-label="Primary categories"
            className="hidden items-center gap-8 md:flex lg:gap-10"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeCategory === item.label;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setActiveCategory(item.label)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative py-1 text-[13.5px] font-semibold transition-colors ${
                    isActive
                      ? "text-primary"
                      : "text-[#525b68] hover:text-primary"
                  }`}
                >
                  {navLabels[item.label]}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 -bottom-0.5 h-[2px] origin-center rounded-full bg-primary transition-[transform,opacity] duration-200 ease-[var(--ease-out)] ${
                      isActive
                        ? "scale-x-100 opacity-100"
                        : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Center-Right: Search Pill */}
          <NavbarSearch variant="desktop" />

          {/* Right: Account & Bag */}
          <div className="flex items-center gap-5 sm:gap-7 lg:gap-8">
            {currentUser ? (
              <div
                ref={accountMenuRef}
                onMouseEnter={openAccountMenu}
                onMouseLeave={scheduleCloseAccountMenu}
                className="relative"
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isAccountMenuOpen}
                  onClick={() =>
                    setIsAccountMenuOpen((prev) => {
                      if (accountCloseTimerRef.current !== null) {
                        window.clearTimeout(accountCloseTimerRef.current);
                        accountCloseTimerRef.current = null;
                      }
                      return !prev;
                    })
                  }
                  className="group inline-flex cursor-pointer items-center gap-2 rounded-full py-1 pr-1.5 pl-1 text-[13.5px] font-semibold text-foreground transition-colors hover:bg-surface hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[8px] font-bold  ring-1 ring-primary/20"
                  >
                    {userInitials}
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:inline">
                    {firstName}
                  </span>
                  <MdKeyboardArrowDown
                    className={`hidden size-4 text-icon-muted transition-transform duration-150 sm:inline ${
                      isAccountMenuOpen ? "rotate-180 text-primary" : ""
                    }`}
                  />
                </button>

                {isAccountMenuOpen && (
                  <div className="absolute top-full right-0 z-50 pt-2">
                  <div
                    role="menu"
                    aria-label="User account menu"
                    className="w-64 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-2 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.18)]"
                  >
                    <div className="border-b border-[#eff2f6] px-2.5 pt-2 pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13.5px] font-semibold text-[#141820]">
                          {currentUser.fullName}
                        </p>
                        {currentUser.role === "admin" && (
                          <span className="shrink-0 rounded-[2px] bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary uppercase">
                            Admin
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11.5px] text-muted-foreground">
                        {currentUser.email}
                      </p>
                      <span
                        className={`mt-2 inline-flex items-center rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                          currentUser.emailVerified
                            ? "bg-[#e6f7ee] text-[#15803d]"
                            : "bg-[#fef3c7] text-[#b45309]"
                        }`}
                      >
                        {currentUser.emailVerified
                          ? t.nav.verifiedEmail
                          : t.nav.verificationPending}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-col gap-0.5">
                      {currentUser.role === "admin" && (
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                        >
                          <MdAdminPanelSettings className="size-4 text-primary" />
                          <span>{t.nav.adminPortal}</span>
                        </Link>
                      )}

                      {!currentUser.emailVerified && (
                        <Link
                          href="/verify-email"
                          role="menuitem"
                          onClick={() => setIsAccountMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium text-[#b45309] transition-colors hover:bg-[#fffbeb]"
                        >
                          <MdOutlineMarkEmailUnread className="size-4" />
                          <span>{t.nav.verifyEmail}</span>
                        </Link>
                      )}

                      <Link
                        href="/orders"
                        role="menuitem"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center justify-between gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        <span className="flex items-center gap-2.5">
                          <MdOutlineLocalShipping className="size-4 text-icon-muted" />
                          <span>{t.nav.orders}</span>
                        </span>
                      </Link>

                      <Link
                        href="/cart"
                        role="menuitem"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center justify-between gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        <span className="flex items-center gap-2.5">
                          <OutlineBagIcon className=" size-4 text-icon-muted"  />
                          <span>{t.nav.cart}</span>
                        </span>
                        {cartCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-primary/10 px-1.5 font-mono text-[10.5px] font-semibold text-primary tabular-nums">
                            {cartCount}
                          </span>
                        )}
                      </Link>

                      <Link
                        href="/wishlist"
                        role="menuitem"
                        onClick={() => setIsAccountMenuOpen(false)}
                        className="flex items-center justify-between gap-2.5 rounded-[3px] px-2.5 py-2 text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        <span className="flex items-center gap-2.5">
                          <MdFavoriteBorder className="size-4 text-icon-muted" />
                          <span>{t.nav.wishlist}</span>
                        </span>
                        {wishlistCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-[#fee2e2] px-1.5 font-mono text-[10.5px] font-semibold text-[#c83232] tabular-nums">
                            {wishlistCount}
                          </span>
                        )}
                      </Link>

                      <button
                        type="button"
                        role="menuitem"
                        disabled={isSigningOut}
                        onClick={handleSignOut}
                        className="mt-1 flex w-full cursor-pointer items-center gap-2.5 rounded-[3px] border-t border-[#eff2f6] px-2.5 pt-2.5 pb-1.5 text-left text-[12.5px] font-medium text-[#c83232] transition-colors hover:bg-[#fef2f2] disabled:opacity-60"
                      >
                        <MdLogout className="size-4" />
                        <span>{isSigningOut ? t.nav.signingOut : t.nav.signOut}</span>
                      </button>
                    </div>
                  </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="group inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-primary"
              >
                <MdPerson className="size-[20px] text-icon-muted transition-colors group-hover:text-primary" />
                <span className="hidden sm:inline">{t.nav.account}</span>
              </Link>
            )}

            <Link
              href="/cart"
              aria-label={`Shopping bag (${cartCount} ${cartCount === 1 ? "item" : "items"})`}
              className="group inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <span className="relative inline-flex items-center justify-center">
                <OutlineBagIcon className="size-[20px] text-icon-muted transition-colors group-hover:text-primary" />
                {cartCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -right-2.5 inline-flex size-4  items-center justify-center rounded-full bg-primary  font-mono text-[7px] leading-none font-bold text-primary-foreground tabular-nums shadow-xs  ring-2 ring-background"
                  >
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </span>
              
            </Link>
          </div>
        </div>
      </header>

      {/* Slide-over Menu Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#1e293b]/20 backdrop-blur-[2px] transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col justify-between bg-surface p-7 shadow-2xl">
            <div className="flex flex-col gap-8">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1.5">
                  
                  <Image
                    src="/imgs/logo-v2.png"
                    alt="D smocks"
                    width={1532}
                    height={340}
                    className="h-7 w-auto object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <MdClose className="size-5" />
                </button>
              </div>

              {/* Mobile Search inside Drawer */}
              <NavbarSearch
                variant="mobile"
                onNavigate={() => setIsDrawerOpen(false)}
              />

              <nav aria-label="Drawer categories" className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive = activeCategory === item.label;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => {
                        setActiveCategory(item.label);
                        setIsDrawerOpen(false);
                      }}
                      className={`group flex items-baseline justify-between rounded-xl px-3.5 py-3 transition-colors ${
                        isActive
                          ? "bg-primary/8 text-primary"
                          : "text-foreground hover:bg-background hover:text-primary"
                      }`}
                    >
                      <span className="text-[15px] font-semibold">
                        {navLabels[item.label]}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex flex-col gap-3 border-t border-background pt-5">
              {currentUser ? (
                <>
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full  font-mono text-[11px] font-bold  ring-1 ring-primary/20">
                      {userInitials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#141820]">
                        {currentUser.fullName}
                      </p>
                      <p className="truncate font-mono text-[10.5px] text-muted-foreground">
                        {currentUser.email}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[12px] font-medium text-[#3d4750]">
                    <Link
                      href="/orders"
                      onClick={() => setIsDrawerOpen(false)}
                      className="flex items-center  gap-2 rounded-[3px] bg-background px-2 py-2 hover:text-primary"
                    >
                      <MdOutlineLocalShipping className="size-3.5 text-icon-muted" />
                      <span>{t.nav.orders}</span>
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => setIsDrawerOpen(false)}
                      className="flex items-center  gap-2 rounded-[3px] bg-background px-2 py-2 hover:text-primary"
                    >
                      <OutlineBagIcon className="size-3.5 text-icon-muted" />
                      <span>{t.nav.cart}</span>
                      {cartCount > 0 && (
                        <span className="font-mono text-[10px] font-bold text-primary">
                          ({cartCount})
                        </span>
                      )}
                    </Link>
                    <Link
                      href="/wishlist"
                      onClick={() => setIsDrawerOpen(false)}
                      className="flex items-center  gap-2 rounded-[3px] bg-background px-2 py-2 hover:text-primary"
                    >
                      <MdFavoriteBorder className="size-3.5 text-icon-muted" />
                      <span>{t.nav.wishlist}</span>
                    </Link>
                  </div>
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                    className="w-full cursor-pointer rounded-[3px] border border-[#f8caca] bg-[#fff5f5] py-2 text-left pl-2 text-[12px] font-semibold text-[#c83232] hover:bg-[#fee2e2]"
                  >
                    {isSigningOut ? t.nav.signingOut : t.nav.signOut}
                  </button>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <Link
                    href="/login"
                    onClick={() => setIsDrawerOpen(false)}
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
                  >
                    <MdPerson className="size-[19px] text-icon-muted" />
                    {t.nav.account}
                  </Link>
                  <Link
                    href="/cart"
                    onClick={() => setIsDrawerOpen(false)}
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
                  >
                    <span className="relative inline-flex items-center">
                      <OutlineBagIcon className="size-[19px] text-icon-muted" />
                      {cartCount > 0 && (
                        <span className="absolute -top-2 -right-2 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[9.5px] font-bold text-primary-foreground tabular-nums">
                          {cartCount > 99 ? "99+" : cartCount}
                        </span>
                      )}
                    </span>
                    <span>{t.nav.bag}</span>
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
