"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  MdArrowDropUp,
  MdClose,
  MdHome,
  MdKeyboardArrowDown,
  MdMenu,
  MdNotificationsNone,
  MdOutlineBarChart,
  MdOutlineCalendarToday,
  MdOutlineDescription,
  MdOutlineGroup,
  MdOutlineHistory,
  MdOutlineHome,
  MdOutlineLocalOffer,
  MdOutlineLocalShipping,
  MdOutlineNearMe,
  MdOutlineSettings,
  MdOutlineShoppingBag,
  MdOutlineShoppingCart,
} from "react-icons/md";
import { AdminCommandSearch } from "@/components/admin-command-search";
import {
  getRequiredPermissionForAdminPath,
  hasPermission,
} from "@/lib/rbac";
import { setCartSyncUser } from "@/data/cart-store";
import {
  getVerifiedAdminOrdersServerSnapshot,
  loadVerifiedAdminOrders,
  subscribeVerifiedAdminOrders,
} from "@/data/admin-orders";

const SidebarSparklineChart = dynamic(
  () =>
    import("@/components/admin-charts").then(
      (mod) => mod.SidebarSparklineChart,
    ),
  {
    ssr: false,
    loading: () => <div className="h-12 w-full" />,
  },
);

export const ADMIN_DATE_RANGES = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
] as const;

export function matchesAdminDateRange(
  dateInput: string | undefined | null,
  presetIndex: number,
): boolean {
  if (presetIndex <= 0) return true; // All Time
  if (!dateInput) return true;
  const dt = new Date(dateInput);
  if (Number.isNaN(dt.getTime())) return true;

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );

  if (presetIndex === 1) {
    // Today
    return dt >= startOfToday;
  }
  if (presetIndex === 2) {
    // Last 7 Days
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - 6);
    return dt >= cutoff;
  }
  if (presetIndex === 3) {
    // Last 30 Days
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - 29);
    return dt >= cutoff;
  }
  if (presetIndex === 4) {
    // This Month
    return (
      dt.getFullYear() === now.getFullYear() && dt.getMonth() === now.getMonth()
    );
  }
  return true;
}

const DATE_PICKER_SECTIONS = new Set<AdminSection>([
  "Overview",
  "Orders",
  "Products",
  "Customers",
  "Audit Log",
]);

export type AdminSection =
  | "Overview"
  | "Orders"
  | "Products"
  | "Customers"
  | "Delivery"
  | "Analytics"
  | "Discounts"
  | "Marketing"
  | "Reports"
  | "Audit Log"
  | "Settings";

const SIDEBAR_ITEMS: readonly {
  name: AdminSection;
  href?: string;
  badge?: string;
  ActiveIcon: React.ComponentType<{ className?: string }>;
  IdleIcon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    name: "Overview",
    href: "/admin",
    ActiveIcon: MdHome,
    IdleIcon: MdOutlineHome,
  },
  {
    name: "Orders",
    href: "/admin/orders",
    ActiveIcon: MdOutlineShoppingCart,
    IdleIcon: MdOutlineShoppingCart,
  },
  {
    name: "Products",
    href: "/admin/products",
    ActiveIcon: MdOutlineShoppingBag,
    IdleIcon: MdOutlineShoppingBag,
  },
  {
    name: "Customers",
    href: "/admin/customers",
    ActiveIcon: MdOutlineGroup,
    IdleIcon: MdOutlineGroup,
  },
  {
    name: "Delivery",
    href: "/admin/delivery",
    ActiveIcon: MdOutlineLocalShipping,
    IdleIcon: MdOutlineLocalShipping,
  },
  /* {
    name: "Analytics",
    ActiveIcon: MdOutlineBarChart,
    IdleIcon: MdOutlineBarChart,
  },
  {
    name: "Discounts",
    ActiveIcon: MdOutlineLocalOffer,
    IdleIcon: MdOutlineLocalOffer,
  },
  {
    name: "Marketing",
    ActiveIcon: MdOutlineNearMe,
    IdleIcon: MdOutlineNearMe,
  },
  {
    name: "Reports",
    ActiveIcon: MdOutlineDescription,
    IdleIcon: MdOutlineDescription,
  }, */
  {
    name: "Audit Log",
    href: "/admin/audit",
    ActiveIcon: MdOutlineHistory,
    IdleIcon: MdOutlineHistory,
  },
  {
    name: "Settings",
    href: "/admin/settings",
    ActiveIcon: MdOutlineSettings,
    IdleIcon: MdOutlineSettings,
  },
];

interface AdminShellProps {
  activeSection: AdminSection;
  onSelectSection?: (section: AdminSection) => void;
  presetIndex?: number;
  onPresetChange?: (index: number) => void;
  children: React.ReactNode;
}

export function AdminShell({
  activeSection,
  onSelectSection,
  presetIndex: controlledPresetIndex,
  onPresetChange,
  children,
}: AdminShellProps) {
  const [internalPresetIndex, setInternalPresetIndex] = useState(0);
  const presetIndex = controlledPresetIndex ?? internalPresetIndex;

  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [openPopover, setOpenPopover] = useState<
    "date" | "notifications" | "profile" | null
  >(null);
  const [unreadNotifications, setUnreadNotifications] = useState(true);
  const verifiedLocalOrders = useSyncExternalStore(
    subscribeVerifiedAdminOrders,
    loadVerifiedAdminOrders,
    getVerifiedAdminOrdersServerSnapshot,
  );
  const [serverOrderAlerts, setServerOrderAlerts] = useState<
    Array<{ orderNumber: string; customerName: string; total: number }>
  >([]);
  const [adminUser, setAdminUser] = useState<{
    fullName: string;
    email: string;
    role: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            authenticated?: boolean;
            user?: { fullName: string; email: string; role: string };
          } | null,
        ) => {
          if (!cancelled && payload?.authenticated && payload.user) {
            setAdminUser(payload.user);
          }
        },
      )
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/orders")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            available?: boolean;
            orders?: Array<{
              orderNumber: string;
              customerName: string;
              total: number;
              paymentStatus: string;
            }>;
          } | null,
        ) => {
          if (
            cancelled ||
            !payload?.available ||
            !Array.isArray(payload.orders)
          ) {
            return;
          }
          setServerOrderAlerts(
            payload.orders
              .filter((o) => o.paymentStatus === "Paid")
              .map((o) => ({
                orderNumber: o.orderNumber.startsWith("#")
                  ? o.orderNumber
                  : `#${o.orderNumber}`,
                customerName: o.customerName,
                total: Number(o.total),
              })),
          );
        },
      )
      .catch(() => {
        // Ignore fetch errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const mergedLiveAlerts = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      orderNumber: string;
      customerName: string;
      total: number;
    }> = [];
    for (const srv of serverOrderAlerts) {
      const k = srv.orderNumber.toUpperCase();
      if (!seen.has(k)) {
        seen.add(k);
        list.push(srv);
      }
    }
    for (const loc of verifiedLocalOrders) {
      const k = loc.orderId.toUpperCase();
      if (!seen.has(k)) {
        seen.add(k);
        list.push({
          orderNumber: loc.orderId,
          customerName: loc.buyer,
          total: loc.total,
        });
      }
    }
    return list;
  }, [serverOrderAlerts, verifiedLocalOrders]);

  const shellAddedRevenue = useMemo(
    () => mergedLiveAlerts.reduce((sum, a) => sum + a.total, 0),
    [mergedLiveAlerts],
  );

  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPopover) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        shellRef.current &&
        !(event.target as HTMLElement).closest("[data-shell-popover]")
      ) {
        setOpenPopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenPopover(null);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openPopover]);

  const activeDateRange =
    ADMIN_DATE_RANGES[presetIndex] ?? ADMIN_DATE_RANGES[0];
  const showDatePicker = DATE_PICKER_SECTIONS.has(activeSection);

  const handlePresetSelect = (idx: number) => {
    if (onPresetChange) {
      onPresetChange(idx);
    } else {
      setInternalPresetIndex(idx);
    }
    setOpenPopover(null);
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network issues and clear local state
    } finally {
      setCartSyncUser(null);
      setAdminUser(null);
      setOpenPopover(null);
      setIsSigningOut(false);
      router.push("/login");
      router.refresh();
    }
  };

  const renderSidebarInner = () => (
    <div className="flex h-full flex-col justify-between bg-surface">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-[#e6eaf0] px-5 pt-5 pb-4">
          <Link
            href="/"
            aria-label="D smocks storefront"
            className="inline-flex items-center gap-2.5 transition-opacity duration-150 hover:opacity-85"
          >
            <Image
              src="/imgs/logo-v2.png"
              alt="D smocks"
              width={1532}
              height={320}
              loading="eager"
              className="h-6 w-auto object-contain"
            />
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-label="Close navigation"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground lg:hidden"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          aria-label="Admin navigation"
          className="mt-1 flex flex-col gap-0.5 px-3"
        >
          {SIDEBAR_ITEMS.filter((item) => {
            if (!adminUser?.role || !item.href) return true;
            const perm = getRequiredPermissionForAdminPath(item.href);
            return !perm || hasPermission(adminUser.role, perm);
          }).map(({ name, href, badge, ActiveIcon, IdleIcon }) => {
            const isActive = activeSection === name;
            const Icon = isActive ? ActiveIcon : IdleIcon;

            const itemClassName = `group flex h-10 w-full cursor-pointer items-center justify-between rounded-[4px] px-3 text-left text-[13.5px] transition-colors duration-150 ease-[var(--ease-out)] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
              isActive
                ? "bg-primary/[0.08] font-semibold text-primary"
                : "font-medium text-[#4a5260] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#141820]"
            }`;

            const innerContent = (
              <>
                <span className="flex items-center gap-3">
                  <Icon
                    className={`size-[19px] shrink-0 ${
                      isActive
                        ? "text-primary"
                        : "text-[#6d7685] group-hover:text-[#141820]"
                    }`}
                  />
                  <span>{name}</span>
                </span>

                {badge && (
                  <span
                    className={`inline-flex h-5 min-w-6 items-center justify-center rounded-[3px] px-1.5 font-mono text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-[#eef1f6] text-[#3d4750]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
                {name === "Orders" && mergedLiveAlerts.length > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-6 items-center justify-center rounded-[3px] px-1.5 font-mono text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-[#eef1f6] text-[#3d4750]"
                    }`}
                  >
                    {mergedLiveAlerts.length}
                  </span>
                )}
              </>
            );

            // Dedicated route links (/admin and /admin/products)
            if (href) {
              return (
                <Link
                  key={name}
                  href={href}
                  onClick={() => {
                    if (name === "Overview" && onSelectSection) {
                      onSelectSection("Overview");
                    }
                    setIsMobileSidebarOpen(false);
                  }}
                  className={itemClassName}
                >
                  {innerContent}
                </Link>
              );
            }

            // If we have an in-page section handler (on /admin), invoke it; otherwise link back to /admin
            if (onSelectSection) {
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    onSelectSection(name);
                    setIsMobileSidebarOpen(false);
                  }}
                  className={itemClassName}
                >
                  {innerContent}
                </button>
              );
            }

            return (
              <Link
                key={name}
                href="/admin"
                onClick={() => setIsMobileSidebarOpen(false)}
                className={itemClassName}
              >
                {innerContent}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Revenue Sparkline Card + Admin Profile */}
      <div className="mt-6 flex flex-col gap-3 p-3">
        <div className="rounded-[4px] border border-[#e6eaf0] bg-surface p-3.5">
          <p className="text-[12px] font-semibold text-[#181d25]">
            Total Revenue
          </p>
          <p className="text-[11px] text-muted-foreground">Orders</p>

          <p className="mt-1.5 font-mono text-[19px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
            £
            {shellAddedRevenue.toLocaleString("en-GB", {
              minimumFractionDigits: shellAddedRevenue > 0 ? 2 : 0,
              maximumFractionDigits: 2,
            })}
          </p>

          <div className="mt-0.5 inline-flex items-center font-mono text-[11px] font-semibold text-[#188656]">
            <MdArrowDropUp className="-ml-1 size-4.5" />
            <span>
              {mergedLiveAlerts.length}{" "}
              {mergedLiveAlerts.length === 1 ? "order" : "orders"}
            </span>
          </div>

          <div className="mt-1.5">
            <SidebarSparklineChart />
          </div>
        </div>

        {/* Store Admin Profile Switcher */}
        <div data-shell-popover className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={openPopover === "profile"}
            onClick={() =>
              setOpenPopover((prev) => (prev === "profile" ? null : "profile"))
            }
            className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-2.5 text-left transition-colors duration-150 hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[3px] bg-primary/10 font-mono text-[12px] font-bold text-primary ring-1 ring-primary/20">
                {(adminUser?.fullName || "Admin")
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")
                  .toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[12.5px] font-semibold text-[#141820]">
                  {adminUser?.fullName || "Admin User"}
                </span>
                <span className="truncate text-[11px] text-muted-foreground capitalize">
                  {adminUser?.role
                    ? adminUser.role === "admin"
                      ? "Store Admin"
                      : adminUser.role.replace(/_/g, " ")
                    : "Admin"}
                </span>
              </span>
            </span>

            <MdKeyboardArrowDown
              className={`size-4 shrink-0 text-muted-foreground transition-transform duration-150 ${
                openPopover === "profile" ? "rotate-180 text-primary" : ""
              }`}
            />
          </button>

          {openPopover === "profile" && (
            <div
              role="menu"
              className="absolute right-0 bottom-full left-0 z-30 mb-1.5 rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
            >
              <Link
                href="/"
                role="menuitem"
                className="block rounded-[3px] px-2.5 py-1.5 text-[12.5px] text-foreground transition-colors hover:bg-background hover:text-primary"
              >
                View Storefront
              </Link>
              <Link
                href="/shop"
                role="menuitem"
                className="block rounded-[3px] px-2.5 py-1.5 text-[12.5px] text-foreground transition-colors hover:bg-background hover:text-primary"
              >
                Browse Catalog
              </Link>
              <button
                type="button"
                role="menuitem"
                disabled={isSigningOut}
                onClick={() => void handleSignOut()}
                className="mt-0.5 block w-full cursor-pointer border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-[#d9383a] transition-opacity hover:opacity-80 disabled:opacity-50"
              >
                {isSigningOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={shellRef}
      className="flex min-h-dvh w-full bg-background text-foreground"
    >
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[252px] shrink-0 border-r border-[#e5e9f0] bg-surface lg:block">
        <div className="sticky top-0 h-dvh overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {renderSidebarInner()}
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {isMobileSidebarOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation drawer"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-[#141820]/30 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 h-full w-[260px] shadow-2xl">
            {renderSidebarInner()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-[#e5e9f0] bg-surface px-5 sm:px-7">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] text-foreground hover:border-primary hover:text-primary lg:hidden"
            >
              <MdMenu className="size-5" />
            </button>

            <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#141820]">
              {activeSection}
            </h1>
          </div>

          {/* Right Header Controls: Cmd+K Search + Date Range + Bell + Avatar */}
          <div className="flex items-center gap-3 sm:gap-4">
            <AdminCommandSearch />
            {/* Date Range Selector (hidden on Delivery & Settings) */}
            {showDatePicker && (
              <div data-shell-popover className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={openPopover === "date"}
                  onClick={() =>
                    setOpenPopover((prev) => (prev === "date" ? null : "date"))
                  }
                  className="inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-[4px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] font-medium text-[#2b313b] transition-colors duration-150 hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:px-3.5"
                >
                  <span className="max-w-[140px] truncate sm:max-w-none">
                    {activeDateRange.label}
                  </span>
                  <MdOutlineCalendarToday className="size-4 shrink-0 text-[#7a8394]" />
                </button>

                {openPopover === "date" && (
                  <ul
                    role="listbox"
                    aria-label="Select reporting date range"
                    className="absolute top-full right-0 z-40 mt-1.5 min-w-[180px] origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
                  >
                    {ADMIN_DATE_RANGES.map((preset, idx) => {
                      const isSelected = idx === presetIndex;
                      return (
                        <li key={preset.id}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handlePresetSelect(idx)}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                              isSelected
                                ? "bg-primary/8 font-semibold text-primary"
                                : "text-foreground hover:bg-background"
                            }`}
                          >
                            {preset.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}

            {/* Notification Bell */}
            <div data-shell-popover className="relative">
              <button
                type="button"
                aria-label="View notifications"
                aria-expanded={openPopover === "notifications"}
                onClick={() => {
                  setOpenPopover((prev) =>
                    prev === "notifications" ? null : "notifications",
                  );
                  setUnreadNotifications(false);
                }}
                className="relative inline-flex size-9 cursor-pointer items-center justify-center rounded-[3px] text-[#3d4750] transition-colors duration-150 hover:bg-background hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <MdNotificationsNone className="size-[21px]" />
                {unreadNotifications && (
                  <span className="absolute top-1.5 right-2 size-2 rounded-full bg-[#e81b60] ring-2 ring-surface" />
                )}
              </button>

              {openPopover === "notifications" && (
                <div className="absolute top-full right-0 z-40 mt-1.5 w-76 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-3.5 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.16)]">
                  <p className="text-[12.5px] font-semibold text-[#141820]">
                     Alerts
                  </p>
                  <ul className="mt-2.5 divide-y divide-[#eff2f6] text-[12px]">
                    {mergedLiveAlerts.slice(0, 3).map((alert) => (
                      <li key={alert.orderNumber} className="py-2">
                        <p className="font-medium text-[#15803d]">
                          Paid order {alert.orderNumber} (£
                          {alert.total.toFixed(2)})
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {alert.customerName} &middot; Paystack Verified
                        </p>
                      </li>
                    ))}
                    <li className="py-2">
                      <p className="font-medium text-[#181d25]">
                        New order #ORD-1045 (£129.99)
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Ama Osei-Bonsu &middot; 12 mins ago
                      </p>
                    </li>
                    <li className="py-2">
                      <p className="font-medium text-[#181d25]">
                        Midnight Woven Batakari running low
                      </p>
                      <p className="text-[11px] text-[#d48817]">
                        12 pieces remaining in Northern Atelier
                      </p>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {/* Header Admin Avatar */}
            <Link
              href="/admin/settings"
              aria-label="Open admin profile settings"
              className="relative size-9 shrink-0 cursor-pointer overflow-hidden rounded-[3px] bg-[#eeeeef] ring-1 ring-black/[0.08] transition-opacity hover:opacity-90"
            >
              <Image
                src="/imgs/products/p-2.jpg"
                alt="Admin avatar"
                width={72}
                height={72}
                sizes="36px"
                className="h-full w-full object-cover object-[50%_15%]"
              />
            </Link>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex flex-1 flex-col gap-5 p-5 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
