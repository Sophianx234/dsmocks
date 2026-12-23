import { NextResponse } from "next/server";
import { createOrderTrackingToken } from "@/lib/guest-order-auth";
import {
  formatPaystackPaymentLabel,
  parsePaystackMetadata,
  resolvePaystackSecretKey,
  syncVerifiedPaystackTransactionToD1,
  type PaystackTransactionData,
} from "@/lib/paystack-server";
import {
  resolveAuthAppUrl,
  sendOrderReceiptEmail,
} from "@/lib/resend-email";

interface PaystackVerifyApiResponse {
  status: boolean;
  message: string;
  data?: PaystackTransactionData;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reference =
    searchParams.get("reference")?.trim() ||
    searchParams.get("trxref")?.trim();

  if (!reference) {
    return NextResponse.json(
      { ok: false, error: "Missing Paystack transaction reference." },
      { status: 400 },
    );
  }

  const secretKey = await resolvePaystackSecretKey();
  if (!secretKey) {
    return NextResponse.json(
      { ok: false, error: "PAYSTACK_SECRET_KEY is not configured." },
      { status: 500 },
    );
  }

  const verifyRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    },
  );

  const payload = (await verifyRes.json()) as PaystackVerifyApiResponse;
  if (!verifyRes.ok || !payload.status || !payload.data) {
    return NextResponse.json(
      {
        ok: false,
        paid: false,
        error: payload.message || "Could not verify Paystack transaction.",
      },
      { status: 400 },
    );
  }

  const tx = payload.data;
  const isPaid = tx.status === "success";
  const meta = parsePaystackMetadata(tx.metadata);
  const paymentMethodLabel = formatPaystackPaymentLabel(tx);

  const { persistedToD1, orderId, orderNumber, paymentId } =
    await syncVerifiedPaystackTransactionToD1(tx);

  const customerEmail = (meta.customerEmail || tx.customer?.email || "").trim();
  const customerName =
    meta.customerName ||
    [tx.customer?.first_name, tx.customer?.last_name]
      .filter(Boolean)
      .join(" ") ||
    "D smocks Customer";

  if (isPaid && customerEmail.includes("@")) {
    try {
      const appUrl = await resolveAuthAppUrl(request);
      const token = await createOrderTrackingToken(customerEmail);
      const trackUrl = `${appUrl}/orders?token=${encodeURIComponent(token)}`;
      await sendOrderReceiptEmail({
        to: customerEmail,
        customerName,
        orderNumber,
        currency: tx.currency || "GHS",
        subtotal: meta.subtotal ?? Number((tx.amount / 100).toFixed(2)),
        shippingFee: meta.shippingFee ?? 0,
        total: meta.total ?? Number((tx.amount / 100).toFixed(2)),
        deliveryAddress: [
          meta.deliveryAddress,
          meta.deliveryCity,
          meta.deliveryRegion,
          meta.deliveryCountry || "Ghana",
        ]
          .filter(Boolean)
          .join(", "),
        items: (meta.items ?? []).map((item) => ({
          title: item.title,
          size: item.size,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        trackUrl,
      });
    } catch {
      // Receipt email is best-effort and must not block checkout confirmation
    }
  }

  return NextResponse.json({
    ok: true,
    paid: isPaid,
    status: tx.status,
    gatewayResponse: tx.gateway_response || "",
    reference: tx.reference,
    paymentId,
    orderId,
    orderNumber,
    amountMajor: Number((tx.amount / 100).toFixed(2)),
    currency: tx.currency,
    channel: tx.channel || "card",
    paymentMethodLabel,
    paidAt: tx.paid_at || new Date().toISOString(),
    persistedToD1,
    customer: {
      name:
        meta.customerName ||
        [tx.customer?.first_name, tx.customer?.last_name]
          .filter(Boolean)
          .join(" ") ||
        "D smocks Customer",
      email: meta.customerEmail || tx.customer?.email || "",
      phone: meta.customerPhone || tx.customer?.phone || "",
    },
    deliveryPin: {
      address: meta.deliveryAddress || "Cantonments, Accra",
      city: meta.deliveryCity || "Accra",
      region: meta.deliveryRegion || "Greater Accra",
      country: meta.deliveryCountry || "Ghana",
      postalCode: meta.deliveryPostalCode || "",
      lat: typeof meta.deliveryLat === "number" ? meta.deliveryLat : 5.6037,
      lng: typeof meta.deliveryLng === "number" ? meta.deliveryLng : -0.187,
      landmarkNote: meta.landmarkNote || "",
    },
    items: meta.items ?? [],
    subtotal: meta.subtotal ?? Number((tx.amount / 100).toFixed(2)),
    shippingFee: meta.shippingFee ?? 0,
    total: meta.total ?? Number((tx.amount / 100).toFixed(2)),
  });
}
