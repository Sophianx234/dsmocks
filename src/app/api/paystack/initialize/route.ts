import { NextResponse } from "next/server";
import {
  resolvePaystackCurrency,
  resolvePaystackSecretKey,
  resolvePublicAppUrl,
  type CheckoutLineItemPayload,
  type PaystackOrderMetadata,
} from "@/lib/paystack-server";
import { recordPendingOrderOnServer } from "@/lib/server-order-ledger";

export interface InitializePaystackCheckoutBody {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address: string;
  apartment?: string;
  city: string;
  region?: string;
  country: string;
  postalCode?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  deliveryNote?: string;
  shippingMethod: "standard" | "express";
  subtotal: number;
  shippingFee: number;
  total: number;
  items: CheckoutLineItemPayload[];
}

interface PaystackInitializeApiResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export async function POST(request: Request) {
  const secretKey = await resolvePaystackSecretKey();
  if (!secretKey) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "PAYSTACK_SECRET_KEY is missing. Check .env.local or .dev.vars.",
      },
      { status: 500 },
    );
  }

  const body = (await request.json()) as InitializePaystackCheckoutBody;
  const email = body.email?.trim();
  const fullName = `${body.firstName?.trim() || ""} ${body.lastName?.trim() || ""}`.trim();

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { ok: false, error: "A valid customer email address is required." },
      { status: 400 },
    );
  }

  const totalAmount = Number(body.total);
  if (Number.isNaN(totalAmount) || totalAmount <= 0) {
    return NextResponse.json(
      { ok: false, error: "Order total must be greater than zero." },
      { status: 400 },
    );
  }

  const shortDigits = String(Math.floor(100000 + Math.random() * 900000));
  const orderId = `ord-${crypto.randomUUID()}`;
  const orderNumber = `#DSM${shortDigits}`;
  const reference = `DSM-${Date.now()}-${shortDigits}`;

  const requestOrigin = request.headers.get("origin")?.trim();
  const callbackBaseUrl =
    requestOrigin && /^https?:\/\//i.test(requestOrigin)
      ? requestOrigin.replace(/\/+$/, "")
      : await resolvePublicAppUrl(request);
  const callbackUrl = `${callbackBaseUrl}/checkout/success`;

  const fullAddress = [body.address?.trim(), body.apartment?.trim()]
    .filter(Boolean)
    .join(", ");

  const safeItems: CheckoutLineItemPayload[] =
    Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : [
          {
            productId: "p-3",
            title: "Midnight Woven Batakari",
            image: "/imgs/products/p-3.jpg",
            size: "L",
            quantity: 1,
            unitPrice: Number(body.subtotal || totalAmount),
          },
        ];

  const collectionSummary =
    safeItems.length === 1
      ? safeItems[0].title
      : `${safeItems[0].title} +${safeItems.length - 1} more`;

  const lat =
    typeof body.deliveryLat === "number" && !Number.isNaN(body.deliveryLat)
      ? body.deliveryLat
      : 5.6037;
  const lng =
    typeof body.deliveryLng === "number" && !Number.isNaN(body.deliveryLng)
      ? body.deliveryLng
      : -0.187;

  const metadata: PaystackOrderMetadata = {
    orderId,
    orderNumber,
    customerName: fullName || "D smocks Shopper",
    customerEmail: email,
    customerPhone: body.phone?.trim() || "",
    collectionSummary,
    items: safeItems,
    subtotal: Number(body.subtotal || totalAmount),
    shippingFee: Number(body.shippingFee || 0),
    total: Number(totalAmount.toFixed(2)),
    deliveryAddress: fullAddress || "Cantonments, Accra",
    deliveryCity: body.city?.trim() || "Accra",
    deliveryRegion: body.region?.trim() || "Greater Accra",
    deliveryCountry: body.country?.trim() || "Ghana",
    deliveryPostalCode: body.postalCode?.trim() || "",
    deliveryLat: lat,
    deliveryLng: lng,
    landmarkNote: body.deliveryNote?.trim() || "",
  };

  // Amount in subunits (pesewas / kobo / pence)
  const amountInSubunits = Math.max(100, Math.round(totalAmount * 100));
  const configuredCurrency = await resolvePaystackCurrency();

  const callPaystackInit = async (currency?: string) => {
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountInSubunits,
        reference,
        callback_url: callbackUrl,
        ...(currency ? { currency } : {}),
        metadata: {
          ...metadata,
          custom_fields: [
            {
              display_name: "Order Number",
              variable_name: "order_number",
              value: orderNumber,
            },
            {
              display_name: "Customer",
              variable_name: "customer_name",
              value: metadata.customerName,
            },
            {
              display_name: "Delivery City",
              variable_name: "delivery_city",
              value: `${metadata.deliveryCity}, ${metadata.deliveryCountry}`,
            },
          ],
        },
      }),
    });

    const json = (await res.json()) as PaystackInitializeApiResponse;
    return { ok: res.ok && json.status, status: res.status, json };
  };

  let initResult = await callPaystackInit(configuredCurrency);

  // If an explicit currency isn't enabled on this Paystack test business, retry using account default currency
  if (
    !initResult.ok &&
    configuredCurrency &&
    initResult.json.message?.toLowerCase().includes("currency")
  ) {
    initResult = await callPaystackInit(undefined);
  }

  if (!initResult.ok || !initResult.json.data?.authorization_url) {
    return NextResponse.json(
      {
        ok: false,
        error:
          initResult.json.message ||
          "Unable to initialize Paystack Payment Screen.",
      },
      { status: 502 },
    );
  }

  // Persist initial Pending order to Cloudflare D1 (or Node dev ledger)
  const { persistedToD1 } = await recordPendingOrderOnServer({
    orderId,
    orderNumber,
    reference: initResult.json.data.reference,
    customerName: metadata.customerName || "D smocks Shopper",
    customerEmail: email,
    customerPhone: metadata.customerPhone || "",
    collectionSummary,
    items: safeItems,
    subtotal: metadata.subtotal ?? totalAmount,
    shippingFee: metadata.shippingFee ?? 0,
    total: metadata.total ?? totalAmount,
    deliveryAddress: metadata.deliveryAddress || "",
    deliveryCity: metadata.deliveryCity || "Accra",
    deliveryRegion: metadata.deliveryRegion || "",
    deliveryCountry: metadata.deliveryCountry || "Ghana",
    deliveryPostalCode: metadata.deliveryPostalCode || "",
    deliveryLat: lat,
    deliveryLng: lng,
    landmarkNote: metadata.landmarkNote || "",
  });

  return NextResponse.json({
    ok: true,
    authorizationUrl: initResult.json.data.authorization_url,
    accessCode: initResult.json.data.access_code,
    reference: initResult.json.data.reference,
    orderId,
    orderNumber,
    callbackUrl,
    persistedToD1,
  });
}
