import { NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { listPlacedOrdersFromServer } from "@/lib/server-order-ledger";

function normalizeOrderNumber(value: string): string {
  return value.trim().replace(/^#+/, "").toUpperCase();
}

export async function GET(request: Request) {
  const limited = checkRateLimit(request, {
    key: "orders:track",
    limit: 20,
    windowMs: 15 * 60 * 1000,
  });
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const rawOrderNumber = searchParams.get("orderNumber") || "";
  const rawEmail = searchParams.get("email") || "";

  const normalizedOrderNumber = normalizeOrderNumber(rawOrderNumber);
  const normalizedEmail = rawEmail.trim().toLowerCase();

  if (!normalizedOrderNumber || !normalizedEmail || !normalizedEmail.includes("@")) {
    return NextResponse.json(
      {
        ok: false,
        error: "Please enter both your order number and the email used at checkout.",
      },
      { status: 400 },
    );
  }

  const { orders } = await listPlacedOrdersFromServer();
  const match = orders.find((order) => {
    const rowNumber = normalizeOrderNumber(order.orderNumber || "");
    const rowRef = normalizeOrderNumber(order.paystackReference || "");
    const rowEmail = (order.customerEmail || "").trim().toLowerCase();
    return (
      rowEmail === normalizedEmail &&
      (rowNumber === normalizedOrderNumber || rowRef === normalizedOrderNumber)
    );
  });

  if (!match) {
    return NextResponse.json(
      {
        ok: false,
        error: "No order matched that order number and email address.",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ok: true,
    order: {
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
    },
  });
}
