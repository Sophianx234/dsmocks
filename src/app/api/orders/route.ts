import { NextResponse } from "next/server";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import { getSessionWithUser } from "@/lib/server-auth-store";
import {
  deleteOrderOnServer,
  listPlacedOrdersFromServer,
  listRecordedPaymentsFromServer,
  updateOrderStatusOnServer,
} from "@/lib/server-order-ledger";

const ALLOWED_ORDER_STATUSES = new Set([
  "Order Placed",
  "Picked",
  "Packed",
  "Shipped",
  "Delivered",
  "Processing",
  "Returned",
]);

export async function GET(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      {
        available: false,
        orders: [],
        payments: [],
        error: "Authentication required.",
      },
      { status: 401 },
    );
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) {
    return NextResponse.json(
      {
        available: false,
        orders: [],
        payments: [],
        error: "Session expired. Please sign in again.",
      },
      { status: 401 },
    );
  }

  const isTeamMember = sessionData.user.role !== "customer";
  const [{ source, orders }, { payments }] = await Promise.all([
    listPlacedOrdersFromServer(),
    isTeamMember
      ? listRecordedPaymentsFromServer()
      : Promise.resolve({ source: "scoped" as const, payments: [] }),
  ]);

  if (!isTeamMember) {
    const userEmail = sessionData.user.email.trim().toLowerCase();
    const scopedOrders = orders.filter(
      (order) => order.customerEmail.trim().toLowerCase() === userEmail,
    );
    return NextResponse.json({
      available: true,
      source,
      orders: scopedOrders,
      payments: [],
    });
  }

  return NextResponse.json({
    available: true,
    source,
    orders,
    payments,
  });
}

export async function PATCH(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData || sessionData.user.role === "customer") {
    return NextResponse.json(
      { ok: false, error: "Admin access required." },
      { status: 403 },
    );
  }

  let body: { orderId?: string; status?: string } = {};
  try {
    body = (await request.json()) as { orderId?: string; status?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const orderId = body.orderId?.trim() || "";
  const status = body.status?.trim() || "";

  if (!orderId || !ALLOWED_ORDER_STATUSES.has(status)) {
    return NextResponse.json(
      { ok: false, error: "A valid orderId and tracking status are required." },
      { status: 400 },
    );
  }

  const result = await updateOrderStatusOnServer(orderId, status);
  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    orderId,
    status,
  });
}

export async function DELETE(request: Request) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData || sessionData.user.role === "customer") {
    return NextResponse.json(
      { ok: false, error: "Admin access required." },
      { status: 403 },
    );
  }

  const url = new URL(request.url);
  let orderId = url.searchParams.get("orderId")?.trim() || "";

  if (!orderId) {
    try {
      const body = (await request.json()) as { orderId?: string };
      orderId = body.orderId?.trim() || "";
    } catch {
      // Ignore empty body
    }
  }

  if (!orderId) {
    return NextResponse.json(
      { ok: false, error: "A valid orderId is required." },
      { status: 400 },
    );
  }

  const result = await deleteOrderOnServer(orderId);
  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    orderId,
  });
}
