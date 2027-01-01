import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import { hasPermission } from "@/lib/rbac";
import { recordAuditEvent } from "@/lib/server-audit-log";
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
  const token = (await import("@/lib/auth-crypto")).readSessionTokenFromRequest(request);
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

  const sessionData = await (await import("@/lib/server-auth-store")).getSessionWithUser(token);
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

  const canReadAllOrders = hasPermission(sessionData.user.role, "orders:read");
  const canReadPayments = hasPermission(sessionData.user.role, "payments:read");
  const [{ source, orders }, { payments }] = await Promise.all([
    listPlacedOrdersFromServer(),
    canReadPayments
      ? listRecordedPaymentsFromServer()
      : Promise.resolve({ source: "scoped" as const, payments: [] }),
  ]);

  if (!canReadAllOrders) {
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
  const auth = await requirePermission(request, "orders:update");
  if (!auth.ok) return auth.response;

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
  if (result.ok) {
    await recordAuditEvent({
      actor: auth.user,
      action: "order.status_updated",
      resource: "order",
      targetId: orderId,
      summary: `Updated order ${orderId} status to ${status}`,
    });
  }
  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    orderId,
    status,
  });
}

export async function DELETE(request: Request) {
  const auth = await requirePermission(request, "orders:delete");
  if (!auth.ok) return auth.response;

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
  if (result.ok) {
    await recordAuditEvent({
      actor: auth.user,
      action: "order.deleted",
      resource: "order",
      targetId: orderId,
      summary: `Deleted order ${orderId}`,
    });
  }
  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    orderId,
  });
}
