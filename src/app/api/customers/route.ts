import { NextResponse } from "next/server";
import {
  deleteCustomerOnServer,
  listRecordedCustomersFromServer,
} from "@/lib/server-order-ledger";

export async function GET() {
  const { source, customers } = await listRecordedCustomersFromServer();

  return NextResponse.json({
    available: true,
    source,
    customers,
  });
}

export async function DELETE(request: Request) {
  const url = new URL(request.url);
  let id = url.searchParams.get("id")?.trim() || "";

  if (!id) {
    try {
      const body = (await request.json()) as { id?: string; email?: string };
      id = body.id?.trim() || body.email?.trim() || "";
    } catch {
      // Ignore empty body
    }
  }

  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Customer id or email is required." },
      { status: 400 },
    );
  }

  const result = await deleteCustomerOnServer(id);
  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    id,
  });
}
