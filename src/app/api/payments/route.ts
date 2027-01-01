import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import { listRecordedPaymentsFromServer } from "@/lib/server-order-ledger";

export async function GET(request: Request) {
  const auth = await requirePermission(request, "payments:read");
  if (!auth.ok) return auth.response;

  const { source, payments } = await listRecordedPaymentsFromServer();

  return NextResponse.json({
    available: true,
    source,
    payments,
  });
}
