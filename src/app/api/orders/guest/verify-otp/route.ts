import { NextResponse } from "next/server";
import {
  verifyGuestOrderOtp,
  verifyOrderTrackingToken,
} from "@/lib/guest-order-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { listPlacedOrdersFromServer } from "@/lib/server-order-ledger";

function projectGuestOrders(
  orders: Awaited<ReturnType<typeof listPlacedOrdersFromServer>>["orders"],
  email: string,
) {
  const normalized = email.trim().toLowerCase();
  return orders
    .filter(
      (order) =>
        order.customerEmail.trim().toLowerCase() === normalized &&
        order.paymentStatus === "Paid",
    )
    .map((match) => ({
      id: match.id,
      orderNumber: match.orderNumber,
      customerEmail: match.customerEmail,
      collectionSummary: match.collectionSummary,
      itemsJson: match.itemsJson,
      subtotal: match.subtotal,
      shippingFee: match.shippingFee,
      total: match.total,
      paystackReference: match.paystackReference,
      paymentStatus: match.paymentStatus,
      status: match.status,
      landmarkNote: match.landmarkNote,
      deliveryAddress: match.deliveryAddress,
      deliveryCity: match.deliveryCity,
      deliveryCountry: match.deliveryCountry,
      createdAt: match.createdAt,
    }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim() || "";
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Missing tracking token." },
      { status: 400 },
    );
  }

  const verified = await verifyOrderTrackingToken(token);
  if (!verified) {
    return NextResponse.json(
      { ok: false, error: "This tracking link is invalid or has expired." },
      { status: 401 },
    );
  }

  const { orders } = await listPlacedOrdersFromServer();
  return NextResponse.json({
    ok: true,
    email: verified.email,
    orders: projectGuestOrders(orders, verified.email),
  });
}

export async function POST(request: Request) {
  const limited = checkRateLimit(request, {
    key: "orders:guest-verify-otp",
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  let body: { email?: string; code?: string } = {};
  try {
    body = (await request.json()) as { email?: string; code?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const email = body.email?.trim().toLowerCase() || "";
  const code = body.code?.trim() || "";
  if (!email || !email.includes("@") || !code) {
    return NextResponse.json(
      { ok: false, error: "Enter both your email and 6-digit code." },
      { status: 400 },
    );
  }

  const verification = await verifyGuestOrderOtp(email, code);
  if (!verification.ok) {
    return NextResponse.json(
      { ok: false, error: verification.error || "Invalid verification code." },
      { status: 401 },
    );
  }

  const { orders } = await listPlacedOrdersFromServer();
  return NextResponse.json({
    ok: true,
    email,
    orders: projectGuestOrders(orders, email),
  });
}
