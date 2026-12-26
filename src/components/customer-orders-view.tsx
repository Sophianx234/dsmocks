"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  MdCheckCircle,
  MdClose,
  MdMailOutline,
  MdOutlineReceiptLong,
  MdSearch,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { OtpInput } from "@/components/otp-input";
import {
  getVerifiedAdminOrdersServerSnapshot,
  loadVerifiedAdminOrders,
  subscribeVerifiedAdminOrders,
} from "@/data/admin-orders";

interface TrackedOrderLineItem {
  productId: string;
  title: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
}

interface TrackedOrderRecord {
  id: string;
  orderNumber: string;
  placedDate: string;
  status:
    | "Order Placed"
    | "Picked"
    | "Packed"
    | "Shipped"
    | "Delivered"
    | "Processing"
    | "Returned";
  paystackReference?: string;
  buyerEmail: string;
  items: TrackedOrderLineItem[];
  subtotal: number;
  shippingCharge: number;
  taxFee: number;
  total: number;
  orderNote: string;
  trackingDates: {
    placed: string;
    picked: string;
    packed: string;
    shipped: string;
    delivered: string;
  };
  completedStepCount: number; // 1..5
}

const TRACKING_STEPS = [
  { key: "placed", label: "Order Placed" },
  { key: "picked", label: "Picked" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Order Shipped" },
  { key: "delivered", label: "Order Delivered" },
] as const;

function formatShortDate(dateInput: Date): string {
  return dateInput.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function buildTrackingMeta(
  status: string,
  createdAtIso?: string,
): {
  normalizedStatus: TrackedOrderRecord["status"];
  completedStepCount: number;
  placedDate: string;
  trackingDates: TrackedOrderRecord["trackingDates"];
} {
  const baseDate = createdAtIso ? new Date(createdAtIso) : new Date();
  const safeBase = Number.isNaN(baseDate.getTime()) ? new Date() : baseDate;

  const normalizedStatus: TrackedOrderRecord["status"] =
    status === "Order Placed" ||
    status === "Picked" ||
    status === "Packed" ||
    status === "Shipped" ||
    status === "Delivered" ||
    status === "Returned"
      ? status
      : "Order Placed";

  const completedStepCount =
    normalizedStatus === "Delivered"
      ? 5
      : normalizedStatus === "Shipped"
        ? 4
        : normalizedStatus === "Packed"
          ? 3
          : normalizedStatus === "Picked"
            ? 2
            : 1;

  return {
    normalizedStatus,
    completedStepCount,
    placedDate: safeBase.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    trackingDates: {
      placed: formatShortDate(safeBase),
      picked: formatShortDate(addDays(safeBase, 1)),
      packed: formatShortDate(addDays(safeBase, 2)),
      shipped: formatShortDate(addDays(safeBase, 3)),
      delivered: formatShortDate(addDays(safeBase, 5)),
    },
  };
}

function mapServerOrderToTracked(row: {
  id: string;
  orderNumber: string;
  customerEmail: string;
  collectionSummary: string;
  itemsJson: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  paystackReference?: string | null;
  paymentStatus: string;
  status: string;
  landmarkNote: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryCountry: string;
  createdAt: string;
}): TrackedOrderRecord {
  let items: TrackedOrderLineItem[] = [
    {
      productId: "midnight-woven-batakari",
      title: row.collectionSummary,
      image: "/imgs/products/p-3.jpg",
      size: "L",
      color: "Indigo",
      quantity: 1,
      unitPrice: Number(row.subtotal || row.total),
    },
  ];

  try {
    const parsed = JSON.parse(row.itemsJson) as Array<{
      productId?: string;
      title?: string;
      image?: string;
      size?: string;
      color?: string;
      quantity?: number;
      unitPrice?: number;
    }>;
    if (Array.isArray(parsed) && parsed.length > 0) {
      items = parsed.map((li) => ({
        productId: li.productId || "midnight-woven-batakari",
        title: li.title || "Handwoven Smock",
        image: li.image || "/imgs/products/p-3.jpg",
        size: li.size || "L",
        color: li.color || "Indigo",
        quantity: li.quantity || 1,
        unitPrice: Number(li.unitPrice || row.total),
      }));
    }
  } catch {
    // Keep default fallback
  }

  const meta = buildTrackingMeta(row.status, row.createdAt);
  const shippingCharge = Number(row.shippingFee || 0);
  const total = Number(row.total);
  const subtotal = Number(row.subtotal || Math.max(0, total - shippingCharge));

  return {
    id: row.id,
    orderNumber: row.orderNumber.startsWith("#")
      ? row.orderNumber
      : `#${row.orderNumber}`,
    placedDate: meta.placedDate,
    status: meta.normalizedStatus,
    paystackReference: row.paystackReference || undefined,
    buyerEmail: row.customerEmail.toLowerCase(),
    items,
    subtotal,
    shippingCharge,
    taxFee: 0,
    total,
    orderNote:
      row.landmarkNote ||
      `Deliver to ${row.deliveryAddress}, ${row.deliveryCity}, ${row.deliveryCountry}.`,
    trackingDates: meta.trackingDates,
    completedStepCount: meta.completedStepCount,
  };
}

export function CustomerOrdersView() {
  const { t } = useLanguage();
  const { formatAmount } = useCurrency();
  const formatMoney = (amount: number) => formatAmount(amount);
  const trackingStepLabels: Record<string, string> = {
    placed: t.orders.orderPlaced,
    picked: t.orders.picked,
    packed: t.orders.packed,
    shipped: t.orders.shipped,
    delivered: t.orders.delivered,
  };
  const localVerifiedOrders = useSyncExternalStore(
    subscribeVerifiedAdminOrders,
    loadVerifiedAdminOrders,
    getVerifiedAdminOrdersServerSnapshot,
  );

  const [serverOrders, setServerOrders] = useState<TrackedOrderRecord[]>([]);
  const [guestLookedUpOrders, setGuestLookedUpOrders] = useState<
    TrackedOrderRecord[]
  >([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [guestEmail, setGuestEmail] = useState("");
  const [guestOtpStep, setGuestOtpStep] = useState<"email" | "otp">("email");
  const [guestOtpCode, setGuestOtpCode] = useState("");
  const [guestInfoMessage, setGuestInfoMessage] = useState<string | null>(null);
  const [guestLookupError, setGuestLookupError] = useState<string | null>(null);
  const [isLookingUpGuest, setIsLookingUpGuest] = useState(false);

  const handleGuestSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = guestEmail.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setGuestLookupError("Please enter a valid email address.");
      return;
    }

    setGuestLookupError(null);
    setGuestInfoMessage(null);
    setIsLookingUpGuest(true);
    try {
      const res = await fetch("/api/orders/guest/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setGuestLookupError(
          payload.error || "Could not send a verification code. Please try again.",
        );
        return;
      }
      setGuestOtpStep("otp");
      setGuestOtpCode("");
      setGuestInfoMessage(
        payload.message ||
          "Enter the 6-digit code sent to your email to view your orders.",
      );
    } catch {
      setGuestLookupError("Could not reach the server. Please try again.");
    } finally {
      setIsLookingUpGuest(false);
    }
  };

  const handleGuestVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = guestEmail.trim().toLowerCase();
    const code = guestOtpCode.replace(/\D/g, "");
    if (code.length !== 6) {
      setGuestLookupError("Enter the 6-digit verification code from your email.");
      return;
    }

    setGuestLookupError(null);
    setIsLookingUpGuest(true);
    try {
      const res = await fetch("/api/orders/guest/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        error?: string;
        orders?: Array<Parameters<typeof mapServerOrderToTracked>[0]>;
      };
      if (!res.ok || !payload.ok) {
        setGuestLookupError(
          payload.error || "Invalid or expired code. Please try again.",
        );
        return;
      }
      const mapped = (payload.orders ?? []).map(mapServerOrderToTracked);
      if (mapped.length === 0) {
        setGuestLookupError("No paid orders were found for this email address.");
        return;
      }
      setGuestLookedUpOrders(mapped);
      setSelectedOrderId(mapped[0].id);
      setGuestInfoMessage(null);
      setGuestOtpCode("");
    } catch {
      setGuestLookupError("Could not verify your code right now. Please try again.");
    } finally {
      setIsLookingUpGuest(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const urlToken = new URLSearchParams(window.location.search)
      .get("token")
      ?.trim();
    if (urlToken) {
      void fetch(
        `/api/orders/guest/verify-otp?token=${encodeURIComponent(urlToken)}`,
        { cache: "no-store" },
      )
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (payload: {
            ok?: boolean;
            orders?: Array<Parameters<typeof mapServerOrderToTracked>[0]>;
          } | null) => {
            if (cancelled || !payload?.ok || !Array.isArray(payload.orders)) {
              return;
            }
            const mapped = payload.orders.map(mapServerOrderToTracked);
            if (mapped.length > 0) {
              setGuestLookedUpOrders(mapped);
              setSelectedOrderId(mapped[0].id);
            }
          },
        )
        .catch(() => {
          // Ignore invalid/expired token silently
        });
    }

    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { authenticated?: boolean; user?: { email: string } } | null) => {
        if (cancelled) return;
        if (payload?.authenticated && payload.user?.email) {
          setCurrentUserEmail(payload.user.email.toLowerCase());
          void fetch("/api/orders", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
              (ordersPayload: {
                available?: boolean;
                orders?: Array<Parameters<typeof mapServerOrderToTracked>[0]>;
              } | null) => {
                if (
                  cancelled ||
                  !ordersPayload?.available ||
                  !Array.isArray(ordersPayload.orders)
                ) {
                  return;
                }
                const mapped = ordersPayload.orders
                  .filter((row) => row.paymentStatus === "Paid")
                  .map(mapServerOrderToTracked);
                setServerOrders(mapped);
              },
            )
            .catch(() => {
              // Ignore network errors
            });
        }
      })
      .catch(() => {
        // Ignore auth check failures
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const allOrders = useMemo<TrackedOrderRecord[]>(() => {
    const seen = new Set<string>();
    const result: TrackedOrderRecord[] = [];

    if (!currentUserEmail) {
      // Guest users ONLY see orders they explicitly verified via Order Number + Email lookup
      for (const guestOrder of guestLookedUpOrders) {
        const key = guestOrder.orderNumber.toUpperCase();
        if (!seen.has(key)) {
          seen.add(key);
          result.push(guestOrder);
        }
      }
      return result;
    }

    // Signed-in users only see orders matching their own email
    for (const srv of serverOrders) {
      if (srv.buyerEmail !== currentUserEmail) continue;
      const key = srv.orderNumber.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(srv);
      }
    }

    for (const loc of localVerifiedOrders) {
      if (loc.buyerEmail.toLowerCase() !== currentUserEmail) continue;
      const key = loc.orderId.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        const meta = buildTrackingMeta(loc.status, loc.paidAt);
        const subtotal = Math.max(0, loc.total - loc.shippingFee);
        result.push({
          id: loc.uid,
          orderNumber: loc.orderId.startsWith("#")
            ? loc.orderId
            : `#${loc.orderId}`,
          placedDate: meta.placedDate,
          status: meta.normalizedStatus,
          paystackReference: loc.paystackReference,
          buyerEmail: loc.buyerEmail.toLowerCase(),
          items: loc.items.map((item) => ({
            productId: item.productId,
            title: item.title,
            image: item.image,
            size: item.size,
            color: "Indigo",
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
          subtotal,
          shippingCharge: loc.shippingFee,
          taxFee: 0,
          total: loc.total,
          orderNote:
            loc.deliveryPin.landmarkNote ||
            `Deliver to ${loc.deliveryPin.address}, ${loc.deliveryPin.city}, ${loc.deliveryPin.country}.`,
          trackingDates: meta.trackingDates,
          completedStepCount: meta.completedStepCount,
        });
      }
    }

    return result;
  }, [serverOrders, guestLookedUpOrders, localVerifiedOrders, currentUserEmail]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allOrders;
    return allOrders.filter(
      (order) =>
        order.orderNumber.toLowerCase().includes(q) ||
        (order.paystackReference?.toLowerCase().includes(q) ?? false) ||
        order.items.some((item) => item.title.toLowerCase().includes(q)),
    );
  }, [allOrders, searchQuery]);

  const activeOrder = useMemo(() => {
    if (selectedOrderId) {
      const match = filteredOrders.find((o) => o.id === selectedOrderId);
      if (match) return match;
    }
    return filteredOrders[0] ?? null;
  }, [filteredOrders, selectedOrderId]);

  const orderNumberBare = activeOrder?.orderNumber.replace(/^#/, "") || "";

  return (
    <main className="mx-auto w-full max-w-[1040px] flex-1 px-6 pt-6 pb-20 sm:px-10">
      {allOrders.length === 0 ? (
        <section
          aria-label="No orders"
          className="flex flex-col items-center justify-center rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-20 text-center"
        >
          <span className="mb-4 inline-flex size-12 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
            <MdOutlineReceiptLong className="size-6" />
          </span>
          <h1 className="font-serif text-3xl tracking-[-0.015em] text-[#141820]">
            You have no orders yet.
          </h1>
          <p className="mt-2 max-w-md text-[13.5px] text-muted-foreground">
            Once you complete a purchase, your order details and live tracking
            timeline will appear here.
          </p>

          {/* Guest Order Lookup (Email -> 6-digit OTP) */}
          {guestOtpStep === "email" ? (
            <form
              onSubmit={handleGuestSendOtp}
              className="mt-7 w-full max-w-md rounded-[4px] border border-[#e3e7ef] bg-background/60 p-5 text-left"
            >
              <h2 className="text-[13.5px] font-semibold tracking-[0.01em] text-[#141820]">
                Ordered as a guest?
              </h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                No order number needed. Enter the email used at checkout and
                we&apos;ll send a 6-digit code to unlock your orders.
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <div className="relative">
                  <MdMailOutline className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8c95a4]" />
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Checkout email address"
                    className="h-10 w-full rounded-[3px] border border-[#dce1ea] bg-surface pr-3 pl-9 text-[12.5px] text-[#141820] placeholder:text-[#8c95a4] focus:border-primary focus:outline-none"
                  />
                </div>
                {guestLookupError && (
                  <p className="text-[12px] font-medium text-[#c83232]">
                    {guestLookupError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isLookingUpGuest}
                  className="mt-1 inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-60"
                >
                  {isLookingUpGuest ? "Sending code..." : "Send Verification Code"}
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleGuestVerifyOtp}
              className="mt-7 w-full max-w-md rounded-[4px] border border-[#e3e7ef] bg-background/60 p-5 text-left"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-[13.5px] font-semibold text-[#141820]">
                    Enter verification code
                  </h2>
                  <p className="mt-0.5 text-[12px] text-muted-foreground">
                    Sent to <span className="font-mono text-[#141820]">{guestEmail}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGuestOtpStep("email");
                    setGuestOtpCode("");
                    setGuestLookupError(null);
                    setGuestInfoMessage(null);
                  }}
                  className="cursor-pointer text-[11.5px] font-medium text-primary hover:underline"
                >
                  Change email
                </button>
              </div>

              {guestInfoMessage && (
                <p className="mt-3 rounded-[3px] border border-[#d6e4f7] bg-[#eaf2fd] px-3 py-2 text-[12px] text-[#1e3a5f]">
                  {guestInfoMessage}
                </p>
              )}

              <div className="mt-4">
                <OtpInput
                  value={guestOtpCode}
                  onChange={setGuestOtpCode}
                  disabled={isLookingUpGuest}
                  hasError={Boolean(guestLookupError)}
                  autoFocus
                />
              </div>

              {guestLookupError && (
                <p className="mt-3 text-[12px] font-medium text-[#c83232]">
                  {guestLookupError}
                </p>
              )}

              <button
                type="submit"
                disabled={isLookingUpGuest || guestOtpCode.replace(/\D/g, "").length !== 6}
                className="mt-4 inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-60"
              >
                {isLookingUpGuest ? "Verifying..." : "View My Orders"}
              </button>
            </form>
          )}

          <Link
            href="/shop"
            className="mt-5 inline-flex h-10 items-center rounded-[3px] border border-[#dce1ea] bg-surface px-6 text-[13px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary"
          >
            Browse Shop
          </Link>
        </section>
      ) : (
        <>
          {/* Multi-Order Switcher + Track Search (hidden when printing invoice) */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          {allOrders.map((order) => {
            const isSelected = activeOrder?.id === order.id;
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => setSelectedOrderId(order.id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-[3px] border px-3 font-mono text-[12px] font-semibold transition-colors ${
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-[#e3e7ef] bg-surface text-[#3d4750] hover:border-primary hover:text-primary"
                }`}
              >
                <span>{order.orderNumber}</span>
                <span
                  className={`rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold ${
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-background text-[#5c6574]"
                  }`}
                >
                  {order.status}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex h-9 w-full items-center gap-2 rounded-[3px] border border-[#e3e7ef] bg-surface px-3 transition-colors focus-within:border-primary sm:w-64">
          <MdSearch className="size-4 shrink-0 text-[#8c95a4]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Track order # or item..."
            aria-label="Track order by number or item"
            className="w-full bg-transparent text-[12.5px] text-[#141820] placeholder:text-[#8c95a4] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="cursor-pointer text-muted-foreground hover:text-primary"
            >
              <MdClose className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {!activeOrder ? (
        <div className="rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-16 text-center">
          <h1 className="font-serif text-2xl text-[#141820]">
            No matching order found
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            Try clearing your search or checking your order number.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="mt-5 inline-flex h-10 cursor-pointer items-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
          >
            Show all orders
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Header Row: Order #125103 + Date (Left) | Print Invoice Button (Right) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-[20px] font-semibold tracking-[-0.02em] text-[#6d7685] sm:text-[22px]">
                Order{" "}
                <span className="font-mono font-bold text-primary">
                  #{orderNumberBare}
                </span>
              </h1>
              <p className="mt-0.5 text-[13px] font-medium text-[#6d7685]">
                {activeOrder.placedDate}
                {activeOrder.paystackReference && (
                  <span className="ml-2 font-mono text-[11.5px] text-[#8c95a4]">
                    &middot; Ref: {activeOrder.paystackReference}
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] bg-primary px-4.5 text-[13px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3] print:hidden"
            >
              <MdOutlineReceiptLong className="size-4.5" />
              <span>{t.orders.printInvoice}</span>
            </button>
          </div>

          {/* CARD 1: Order Tracking (5-Step Horizontal Progress Tracker) */}
          <section
            aria-label="Order tracking timeline"
            className="rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-6 sm:px-8 sm:py-7"
          >
            <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-[#141820]">
              Order Tracking
            </h2>

            <div className="mt-7 overflow-x-auto pb-1">
              <div className="flex min-w-[640px] items-start justify-between">
                {TRACKING_STEPS.map((step, idx) => {
                  const isCompleted = idx < activeOrder.completedStepCount;
                  const stepDate = activeOrder.trackingDates[step.key];

                  return (
                    <div
                      key={step.key}
                      className="flex flex-1 items-center last:flex-none"
                    >
                      {/* Step Label + Check Badge + Date */}
                      <div className="flex flex-col items-center text-center">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            className={`text-[13.5px] font-semibold ${
                              isCompleted
                                ? "text-[#141820]"
                                : "text-[#8c95a4]"
                            }`}
                          >
                            {trackingStepLabels[step.key] ?? step.label}
                          </span>
                          {isCompleted && (
                            <MdCheckCircle
                              aria-label="Completed"
                              className="size-[17px] shrink-0 text-[#15803d]"
                            />
                          )}
                        </div>
                        <span className="mt-1.5 font-mono text-[12px] text-[#7c8594]">
                          {stepDate}
                        </span>
                      </div>

                      {/* Dashed Connector Line between steps */}
                      {idx < TRACKING_STEPS.length - 1 && (
                        <div
                          aria-hidden="true"
                          className={`mx-4 -mt-5 h-0 flex-1 border-t-[1.5px] border-dashed ${
                            idx < activeOrder.completedStepCount - 1
                              ? "border-[#94a3b8]"
                              : "border-[#cbd5e1]"
                          }`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* CARD 2: Order Items + Financial Summary */}
          <section
            aria-label="Order items"
            className="rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-6 sm:px-8 sm:py-7"
          >
            <h2 className="border-b border-[#eceff4] pb-5 text-[17px] font-semibold tracking-[-0.015em] text-[#141820]">
              {t.orders.orderItems}
            </h2>

            <ul className="divide-y divide-[#f2f4f8]">
              {activeOrder.items.map((item, idx) => (
                <li
                  key={`${item.productId}-${idx}`}
                  className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-5">
                    <Link
                      href={`/shop/${item.productId}`}
                      className="relative size-22 shrink-0 overflow-hidden rounded-[3px] bg-[#f3f5f8] sm:size-24"
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={192}
                        height={192}
                        sizes="96px"
                        unoptimized={
                          item.image.startsWith("blob:") ||
                          item.image.startsWith("/api/media/")
                        }
                        className="h-full w-full object-cover object-center transition-transform duration-200 hover:scale-[1.03]"
                      />
                    </Link>

                    <div className="flex flex-col">
                      <Link
                        href={`/shop/${item.productId}`}
                        className="text-[15.5px] font-semibold text-[#141820] transition-colors hover:text-primary"
                      >
                        {item.title}
                      </Link>
                      <span className="mt-1.5 text-[13px] text-[#7c8594]">
                        Size: {item.size}
                      </span>
                      <span className="mt-0.5 text-[13px] text-[#7c8594]">
                        Color: {item.color}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-10 font-mono text-[14.5px] tabular-nums sm:justify-end sm:gap-16">
                    <span className="text-[#5c6574]">
                      {formatMoney(item.unitPrice)} &times; {item.quantity}
                    </span>
                    <span className="min-w-[78px] text-right font-semibold text-[#141820]">
                      {formatMoney(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {/* Subtotal, Shipping Charge, Tax Fee & Total */}
            <div className="mt-2 flex flex-col gap-3.5 border-t border-[#eceff4] pt-6 text-[14px]">
              <div className="flex items-center justify-between text-[#5c6574]">
                <span>{t.orders.subtotal}</span>
                <span className="font-mono font-medium text-[#141820] tabular-nums">
                  {formatAmount(activeOrder.subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[#5c6574]">
                <span>{t.orders.shippingCharge}</span>
                <span className="font-mono font-medium text-[#141820] tabular-nums">
                  {formatAmount(activeOrder.shippingCharge)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[#5c6574]">
                <span>{t.orders.taxFee}</span>
                <span className="font-mono font-medium text-[#141820] tabular-nums">
                  {formatAmount(activeOrder.taxFee)}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-between text-[15.5px] font-bold text-[#141820]">
                <span>{t.orders.total}</span>
                <span className="font-mono tabular-nums">
                  {formatAmount(activeOrder.total)}
                </span>
              </div>
            </div>
          </section>

          {/* Bottom Order Note */}
          <div className="px-1 pt-1">
            <h3 className="text-[13.5px] font-semibold text-[#141820]">
              Order Note:
            </h3>
            <p className="mt-1.5 max-w-[75ch] text-[13px] leading-relaxed text-[#6d7685]">
              {activeOrder.orderNote}
            </p>
          </div>
        </div>
      )}
        </>
      )}
    </main>
  );
}
