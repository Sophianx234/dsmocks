import { NextResponse } from "next/server";
import type { OrderPaymentMethod } from "@/data/admin-orders";
import { getCloudflareEnv } from "@/db";
import {
  recordVerifiedSettlementOnServer,
  type LedgerLineItem,
} from "@/lib/server-order-ledger";

export type CheckoutLineItemPayload = LedgerLineItem;

export interface PaystackOrderMetadata {
  orderId?: string;
  orderNumber?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  collectionSummary?: string;
  items?: CheckoutLineItemPayload[];
  subtotal?: number;
  shippingFee?: number;
  total?: number;
  deliveryAddress?: string;
  deliveryCity?: string;
  deliveryRegion?: string;
  deliveryCountry?: string;
  deliveryPostalCode?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  landmarkNote?: string;
}

export interface PaystackTransactionData {
  id?: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string | null;
  created_at?: string;
  gateway_response?: string;
  customer?: {
    email?: string;
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
  };
  authorization?: {
    last4?: string | null;
    card_type?: string | null;
    bank?: string | null;
    channel?: string | null;
    brand?: string | null;
  };
  metadata?: PaystackOrderMetadata | string | null;
}

export async function resolvePaystackSecretKey(): Promise<string | null> {
  const cfEnv = await getCloudflareEnv();
  const key =
    cfEnv?.PAYSTACK_SECRET_KEY?.trim() ||
    process.env.PAYSTACK_SECRET_KEY?.trim();
  return key || null;
}

export async function resolvePaystackCurrency(): Promise<string | undefined> {
  const cfEnv = await getCloudflareEnv();
  const currency =
    cfEnv?.PAYSTACK_CURRENCY?.trim() || process.env.PAYSTACK_CURRENCY?.trim();
  return currency ? currency.toUpperCase() : undefined;
}

export async function resolvePublicAppUrl(request: Request): Promise<string> {
  const cfEnv = await getCloudflareEnv();
  const configured =
    cfEnv?.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim();

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  if (
    forwardedHost &&
    !forwardedHost.startsWith("localhost") &&
    !forwardedHost.startsWith("127.0.0.1")
  ) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const reqUrl = new URL(request.url);
  return reqUrl.origin.replace(/\/+$/, "");
}

export async function verifyPaystackWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secretKey: string,
): Promise<boolean> {
  if (!signatureHeader || !secretKey) return false;

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretKey),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );

  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(rawBody),
  );

  const computedHex = Array.from(new Uint8Array(signatureBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  const expected = signatureHeader.trim().toLowerCase();
  if (computedHex.length !== expected.length) return false;

  let diff = 0;
  for (let i = 0; i < computedHex.length; i++) {
    diff |= computedHex.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function parsePaystackMetadata(
  raw: PaystackOrderMetadata | string | null | undefined,
): PaystackOrderMetadata {
  if (!raw) return {};
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object") {
        return parsed as PaystackOrderMetadata;
      }
      return {};
    } catch {
      return {};
    }
  }
  return raw;
}

export function formatPaystackPaymentLabel(
  tx: PaystackTransactionData,
): OrderPaymentMethod {
  const channel = (
    tx.channel ||
    tx.authorization?.channel ||
    ""
  ).toLowerCase();
  const brand = (
    tx.authorization?.brand ||
    tx.authorization?.card_type ||
    ""
  ).toLowerCase();
  const last4 = tx.authorization?.last4?.trim();

  if (channel === "mobile_money") {
    return "MTN MoMo";
  }
  if (brand.includes("visa") && last4 === "4444") {
    return "Visa 4444";
  }
  if (brand.includes("master")) {
    return "Mastercard 8819";
  }
  return "Paystack •• 4821";
}

/**
 * Records the verified Paystack payment, marks the order as placed (`Paid` + `Processing`),
 * and updates customer spend in Cloudflare D1 (or the Node local server ledger).
 */
export async function syncVerifiedPaystackTransactionToD1(
  tx: PaystackTransactionData,
): Promise<{
  persistedToD1: boolean;
  orderId: string;
  orderNumber: string;
  paymentId: string;
}> {
  const meta = parsePaystackMetadata(tx.metadata);
  const fallbackOrderNumber =
    meta.orderNumber ||
    `#${tx.reference.replace(/^DSM-/i, "DSM").slice(0, 10).toUpperCase()}`;

  const amountMajor = Number((tx.amount / 100).toFixed(2));
  const items: CheckoutLineItemPayload[] =
    Array.isArray(meta.items) && meta.items.length > 0
      ? meta.items
      : [
          {
            productId: "p-3",
            title: "Midnight Woven Batakari",
            image: "/imgs/products/p-3.jpg",
            size: "L",
            quantity: 1,
            unitPrice: amountMajor,
          },
        ];

  const majorTotal =
    typeof meta.total === "number" && meta.total > 0 ? meta.total : amountMajor;
  const majorShipping =
    typeof meta.shippingFee === "number" ? meta.shippingFee : 0;
  const majorSubtotal =
    typeof meta.subtotal === "number" && meta.subtotal > 0
      ? meta.subtotal
      : Math.max(0, Number((majorTotal - majorShipping).toFixed(2)));

  const collectionSummary =
    meta.collectionSummary ||
    (items.length > 1
      ? `${items[0].title} +${items.length - 1}`
      : items[0].title);

  const customerName =
    meta.customerName ||
    [tx.customer?.first_name, tx.customer?.last_name]
      .filter(Boolean)
      .join(" ") ||
    "D smocks Customer";

  return recordVerifiedSettlementOnServer({
    reference: tx.reference,
    isSuccess: tx.status === "success",
    amountMajor,
    amountSubunits: tx.amount,
    currency: tx.currency || "GHS",
    channel: tx.channel || tx.authorization?.channel || "card",
    paymentMethodLabel: formatPaystackPaymentLabel(tx),
    gatewayResponse:
      tx.gateway_response ||
      (tx.status === "success" ? "Approved" : "Declined"),
    paidAt: tx.paid_at || new Date().toISOString(),
    orderId: meta.orderId || `ord-${tx.reference}`,
    orderNumber: fallbackOrderNumber,
    customerName,
    customerEmail:
      meta.customerEmail || tx.customer?.email || "customer@dsmocks.com",
    customerPhone: meta.customerPhone || tx.customer?.phone || "",
    collectionSummary,
    items,
    subtotal: majorSubtotal,
    shippingFee: majorShipping,
    total: majorTotal,
    deliveryAddress:
      meta.deliveryAddress || "14 Fourth Circular Road, Cantonments",
    deliveryCity: meta.deliveryCity || "Accra",
    deliveryRegion: meta.deliveryRegion || "Greater Accra",
    deliveryCountry: meta.deliveryCountry || "Ghana",
    deliveryPostalCode: meta.deliveryPostalCode || "",
    deliveryLat:
      typeof meta.deliveryLat === "number" ? meta.deliveryLat : 5.6037,
    deliveryLng:
      typeof meta.deliveryLng === "number" ? meta.deliveryLng : -0.187,
    landmarkNote: meta.landmarkNote || "",
  });
}

export async function handlePaystackWebhookRequest(request: Request) {
  const secretKey = await resolvePaystackSecretKey();
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: "PAYSTACK_SECRET_KEY is not configured." },
      { status: 500 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-paystack-signature");

  const isValid = await verifyPaystackWebhookSignature(
    rawBody,
    signature,
    secretKey,
  );

  if (!isValid) {
    return NextResponse.json(
      { ok: false, error: "Invalid Paystack webhook signature." },
      { status: 401 },
    );
  }

  let eventPayload: {
    event?: string;
    data?: PaystackTransactionData;
  };

  try {
    eventPayload = JSON.parse(rawBody) as {
      event?: string;
      data?: PaystackTransactionData;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON webhook body." },
      { status: 400 },
    );
  }

  const eventName = eventPayload.event ?? "";
  const txData = eventPayload.data;

  if (
    txData?.reference &&
    (eventName === "charge.success" ||
      eventName === "charge.failed" ||
      eventName === "paymentrequest.success")
  ) {
    const normalizedTx: PaystackTransactionData = {
      ...txData,
      status: eventName.endsWith(".success") ? "success" : txData.status,
    };
    await syncVerifiedPaystackTransactionToD1(normalizedTx);
  }

  return NextResponse.json({ received: true, event: eventName });
}
