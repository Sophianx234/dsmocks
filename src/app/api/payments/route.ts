import { NextResponse } from "next/server";
import { listRecordedPaymentsFromServer } from "@/lib/server-order-ledger";

export async function GET() {
  const { source, payments } = await listRecordedPaymentsFromServer();

  return NextResponse.json({
    available: true,
    source,
    payments,
  });
}
