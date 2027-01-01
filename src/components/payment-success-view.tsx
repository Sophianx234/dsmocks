"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  MdCheck,
  MdOutlinePrint,
  MdOutlineReceiptLong,
} from "react-icons/md";
import {
  upsertVerifiedAdminOrder,
  type OrderDeliveryPin,
  type OrderPaymentMethod,
} from "@/data/admin-orders";
import { clearCartAfterPayment } from "@/data/cart-store";
import { STANDARD_SIZES, type StandardSize } from "@/data/products";

export interface VerifiedSuccessOrderData {
  ok: boolean;
  paid: boolean;
  status?: string;
  gatewayResponse?: string;
  reference: string;
  paymentId?: string;
  orderId: string;
  orderNumber: string;
  amountMajor: number;
  currency: string;
  channel: string;
  paymentMethodLabel: OrderPaymentMethod;
  paidAt: string;
  persistedToD1?: boolean;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  deliveryPin: OrderDeliveryPin;
  items: Array<{
    productId: string;
    title: string;
    image: string;
    size: string;
    quantity: number;
    unitPrice: number;
  }>;
  subtotal: number;
  shippingFee: number;
  total: number;
}

export const LAST_VERIFIED_ORDER_SESSION_KEY =
  "dsmocks_last_verified_order_v1";

let cachedSuccessRaw: string | null = null;
let cachedSuccessParsed: VerifiedSuccessOrderData | null = null;

function subscribeSessionReceipt() {
  return () => {};
}

function getSessionReceiptServerSnapshot(): VerifiedSuccessOrderData | null {
  return null;
}

function loadSessionReceiptSnapshot(): VerifiedSuccessOrderData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(LAST_VERIFIED_ORDER_SESSION_KEY);
    if (raw === cachedSuccessRaw) return cachedSuccessParsed;
    cachedSuccessRaw = raw;
    if (!raw) {
      cachedSuccessParsed = null;
      return null;
    }
    cachedSuccessParsed = JSON.parse(raw) as VerifiedSuccessOrderData;
    return cachedSuccessParsed;
  } catch {
    return null;
  }
}

export function persistVerifiedOrderToClientStores(
  data: VerifiedSuccessOrderData,
) {
  try {
    window.sessionStorage.removeItem("dsmocks_checkout_draft_v1");
    window.sessionStorage.setItem(
      LAST_VERIFIED_ORDER_SESSION_KEY,
      JSON.stringify(data),
    );
  } catch {
    // Ignore sessionStorage quota issues
  }

  clearCartAfterPayment();

  const paidDate = data.paidAt ? new Date(data.paidAt) : new Date();
  const validDate = !Number.isNaN(paidDate.getTime());
  const dateLabel = validDate
    ? `${String(paidDate.getUTCMonth() + 1).padStart(2, "0")}/${String(paidDate.getUTCDate()).padStart(2, "0")}/${String(paidDate.getUTCFullYear()).slice(-2)}`
    : "12/26/26";
  const timeLabel = validDate
    ? `${String(paidDate.getUTCHours()).padStart(2, "0")}:${String(paidDate.getUTCMinutes()).padStart(2, "0")} GMT`
    : "12:00 GMT";

  const normalizedItems =
    data.items.length > 0
      ? data.items.map((item) => ({
          productId: item.productId || "p-3",
          title: item.title || "Midnight Woven Batakari",
          image: item.image || "/imgs/products/p-3.jpg",
          size: STANDARD_SIZES.includes(item.size as StandardSize)
            ? (item.size as StandardSize)
            : ("L" as StandardSize),
          quantity: item.quantity || 1,
          unitPrice: Number(item.unitPrice || data.total),
        }))
      : [
          {
            productId: "p-3",
            title: "Midnight Woven Batakari",
            image: "/imgs/products/p-3.jpg",
            size: "L" as StandardSize,
            quantity: 1,
            unitPrice: Number(data.total),
          },
        ];

  upsertVerifiedAdminOrder({
    uid: data.orderId,
    orderId: data.orderNumber.startsWith("#")
      ? data.orderNumber
      : `#${data.orderNumber}`,
    collectionItem:
      normalizedItems.length > 1
        ? `${normalizedItems[0].title} +${normalizedItems.length - 1}`
        : normalizedItems[0].title,
    buyer: data.customer.name || "D smocks Shopper",
    buyerEmail: data.customer.email || "customer@dsmocks.com",
    buyerPhone: data.customer.phone || "020 000 0000",
    buyerAvatar: normalizedItems[0].image,
    date: dateLabel,
    placedAtTime: timeLabel,
    total: Number(data.total),
    shippingFee: Number(data.shippingFee),
    paymentMethod: data.paymentMethodLabel || "Paystack •• 4821",
    paystackReference: data.reference,
    paymentStatus: "Paid",
    paidAt: data.paidAt,
    status: "Order Placed",
    deliveryPin: data.deliveryPin,
    items: normalizedItems,
  });
}

function formatMoney(currency: string, amount: number): string {
  const safeCurrency = currency?.toUpperCase() || "GHS";
  const prefix =
    safeCurrency === "GBP"
      ? "£"
      : safeCurrency === "USD"
        ? "$"
        : `${safeCurrency} `;
  return `${prefix}${amount.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PaymentSuccessView() {
  const searchParams = useSearchParams();

  const referenceParam =
    searchParams.get("reference")?.trim() ||
    searchParams.get("trxref")?.trim() ||
    "";

  const cachedReceipt = useSyncExternalStore(
    subscribeSessionReceipt,
    loadSessionReceiptSnapshot,
    getSessionReceiptServerSnapshot,
  );

  const matchingCachedReceipt =
    cachedReceipt &&
    cachedReceipt.paid &&
    (!referenceParam || cachedReceipt.reference === referenceParam)
      ? cachedReceipt
      : null;

  const [fetchedOrder, setFetchedOrder] =
    useState<VerifiedSuccessOrderData | null>(null);
  const [fetchFailed, setFetchFailed] = useState<string | null>(null);

  useEffect(() => {
    if (matchingCachedReceipt || !referenceParam) return;

    let cancelled = false;
    void fetch(
      `/api/paystack/verify?reference=${encodeURIComponent(referenceParam)}`,
      { cache: "no-store" },
    )
      .then((res) => res.json())
      .then((payload: Partial<VerifiedSuccessOrderData> & { error?: string }) => {
        if (cancelled) return;

        if (!payload.ok || !payload.paid) {
          setFetchFailed(
            payload.gatewayResponse ||
              payload.error ||
              "Your payment could not be confirmed on Paystack. Your checkout details are still saved.",
          );
          return;
        }

        const verified: VerifiedSuccessOrderData = {
          ok: true,
          paid: true,
          status: payload.status || "success",
          gatewayResponse: payload.gatewayResponse || "Approved",
          reference: payload.reference || referenceParam,
          paymentId: payload.paymentId,
          orderId: payload.orderId || `ord-${referenceParam}`,
          orderNumber: payload.orderNumber || "#DSM202601",
          amountMajor: Number(payload.amountMajor ?? payload.total ?? 0),
          currency: payload.currency || "GHS",
          channel: payload.channel || "card",
          paymentMethodLabel:
            payload.paymentMethodLabel || "Paystack •• 4821",
          paidAt: payload.paidAt || new Date().toISOString(),
          persistedToD1: payload.persistedToD1,
          customer: payload.customer || {
            name: "D smocks Customer",
            email: "",
            phone: "",
          },
          deliveryPin: payload.deliveryPin || {
            address: "14 Fourth Circular Road, Cantonments",
            city: "Accra",
            region: "Greater Accra",
            country: "Ghana",
            postalCode: "",
            lat: 5.6037,
            lng: -0.187,
            landmarkNote: "",
          },
          items: payload.items || [],
          subtotal: Number(payload.subtotal ?? payload.total ?? 0),
          shippingFee: Number(payload.shippingFee ?? 0),
          total: Number(payload.total ?? payload.amountMajor ?? 0),
        };

        persistVerifiedOrderToClientStores(verified);
        setFetchedOrder(verified);
      })
      .catch(() => {
        if (cancelled) return;
        setFetchFailed(
          "Could not load your order confirmation right now. Please refresh this page.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [matchingCachedReceipt, referenceParam]);

  const order = matchingCachedReceipt ?? fetchedOrder;
  const isLoading = !order && Boolean(referenceParam) && !fetchFailed;

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div
          role="status"
          aria-label="Confirming payment"
          className="relative flex size-14 items-center justify-center"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[2.5px] border-primary/12"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-[2.5px] border-transparent border-t-primary border-r-primary/40"
          />
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-primary/80"
          />
        </div>
        <h1 className="mt-5 font-serif text-2xl text-[#141820] sm:text-3xl">
          Confirming your order...
        </h1>
        
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <header className="w-full border-b border-[#e5e9f0] bg-surface">
          <div className="mx-auto flex h-[74px] w-full max-w-[960px] items-center justify-between px-6 sm:px-10">
            <Link href="/" aria-label="D smocks home">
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
              href="/shop"
              className="text-[13px] font-semibold text-primary hover:underline"
            >
              Browse Shop
            </Link>
          </div>
        </header>

        <main className="mx-auto flex max-w-[520px] flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <MdOutlineReceiptLong className="size-11 text-primary" />
          <h1 className="mt-3 font-serif text-3xl text-[#141820]">
            {fetchFailed ? "Unable to Load Receipt" : "No Recent Order Found"}
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#5c6574]">
            {fetchFailed ||
              "Complete checkout to view your confirmed order receipt and items."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
            >
              Browse Shop
            </Link>
            <Link
              href="/orders"
              className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#2b313b] hover:border-primary hover:text-primary"
            >
              View Orders
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const paidDateObj = new Date(order.paidAt);
  const formattedDate = !Number.isNaN(paidDateObj.getTime())
    ? paidDateObj.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "December 26, 2026";

  const orderNumberBare = order.orderNumber.replace(/^#/, "");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Minimal Header */}
      <header className="w-full border-b border-[#e5e9f0] bg-surface print:hidden">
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
            href="/shop"
            className="text-[13px] font-semibold text-primary transition-opacity hover:opacity-80"
          >
            Continue Shopping
          </Link>
        </div>
      </header>

      {/* Centered Receipt Layout (matching attached reference) */}
      <main className="mx-auto w-full max-w-[660px] flex-1 px-6 pt-12 pb-20 sm:px-8 sm:pt-14 sm:pb-24">
        {/* Green Check Circle + Thank you Hero */}
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden="true"
            className="inline-flex size-12 items-center justify-center rounded-full border-2 border-[#16a34a] bg-[#eefaf4] text-[#16a34a]"
          >
            <MdCheck className="size-6" />
          </span>

          <h1 className="mt-5 font-serif text-[32px] leading-[1.15] tracking-[-0.02em] text-[#141820] sm:text-[38px]">
            Thank you
            <br />
            Your order has been received
          </h1>

          <p className="mt-2.5 text-[13.5px] text-[#6d7685]">
            {order.customer.email
              ? `We have sent your order confirmation to ${order.customer.email}`
              : "Your payment is confirmed and your order is being prepared."}
          </p>
        </div>

        {/* Order details Card */}
        <section
          aria-label="Order details"
          className="mt-9 rounded-[4px] border border-[#e6eaf0] bg-surface px-7 py-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:px-9 sm:py-7"
        >
          <h2 className="text-[19px] font-medium tracking-[-0.015em] text-[#141820]">
            Order details
          </h2>

          <dl className="mt-5 space-y-2.5 text-[13.5px]">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#5c6574]">Order number:</dt>
              <dd className="font-mono font-semibold text-[#141820]">
                {orderNumberBare}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#5c6574]">Date:</dt>
              <dd className="font-medium text-[#141820]">{formattedDate}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[#5c6574]">Payment method:</dt>
              <dd className="font-medium text-[#141820]">
                {order.paymentMethodLabel}
              </dd>
            </div>
          </dl>

          <div className="my-5 border-t border-dashed border-[#dde3ec]" />

          <dl className="ml-auto flex max-w-[260px] flex-col gap-2 text-[13.5px]">
            <div className="flex items-center justify-between gap-6">
              <dt className="text-[#5c6574]">Subtotal:</dt>
              <dd className="font-mono font-semibold text-[#141820] tabular-nums">
                {formatMoney(order.currency, order.subtotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-6">
              <dt className="text-[#5c6574]">Delivery:</dt>
              <dd className="font-mono font-semibold text-[#141820] tabular-nums">
                {order.shippingFee > 0
                  ? formatMoney(order.currency, order.shippingFee)
                  : "Free"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-6 pt-1 text-[14.5px]">
              <dt className="font-medium text-[#141820]">Total:</dt>
              <dd className="font-mono font-bold text-[#141820] tabular-nums">
                {formatMoney(order.currency, order.total)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Products List */}
        <section aria-label="Ordered products" className="mt-10 px-1 sm:px-2">
          <h2 className="text-[20px] font-medium tracking-[-0.015em] text-[#141820]">
            Products
          </h2>

          <ul className="mt-4 divide-y divide-dashed divide-[#d8dee8]">
            {order.items.map((item, idx) => {
              const lineTotal =
                Number(item.unitPrice || 0) * Math.max(1, item.quantity || 1);
              return (
                <li
                  key={`${item.productId}-${idx}`}
                  className="flex items-start justify-between gap-6 py-4 first:pt-2"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/shop/${item.productId}`}
                      className="text-[14.5px] font-semibold text-[#141820] transition-colors hover:text-primary"
                    >
                      {item.quantity} &times; {item.title}
                    </Link>
                    <div className="mt-1 flex flex-col gap-0.5 text-[12.5px] text-[#5c6574]">
                      <span>Size: {item.size}</span>
                      <Link
                        href={`/shop/${item.productId}`}
                        className="w-fit text-primary underline underline-offset-3 hover:opacity-80"
                      >
                        View product details
                      </Link>
                    </div>
                  </div>

                  <span className="shrink-0 font-mono text-[14px] font-semibold text-[#141820] tabular-nums">
                    {formatMoney(order.currency, lineTotal)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Bottom Actions */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 print:hidden">
          <Link
            href="/orders"
            className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
          >
            Track Order
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#2b313b] transition-colors hover:border-primary hover:text-primary"
          >
            <MdOutlinePrint className="size-4" />
            <span>Print Receipt</span>
          </button>
        </div>
      </main>
    </div>
  );
}
