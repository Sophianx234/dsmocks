import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import { listAuditEvents } from "@/lib/server-audit-log";

export async function GET(request: Request) {
  const auth = await requirePermission(request, "audit:read");
  if (!auth.ok) return auth.response;

  const { entries, source } = await listAuditEvents();
  return NextResponse.json({
    ok: true,
    source,
    entries,
  });
}
