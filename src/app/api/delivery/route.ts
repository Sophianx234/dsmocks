import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import { recordAuditEvent } from "@/lib/server-audit-log";
import {
  getDeliverySettingsFromServer,
  saveDeliverySettingsOnServer,
  type CourierContactRule,
  type DeliveryRegionRule,
} from "@/lib/server-delivery-store";

export async function GET() {
  const data = await getDeliverySettingsFromServer();
  return NextResponse.json({
    ok: true,
    source: data.source,
    regions: data.regions,
    couriers: data.couriers,
  });
}

export async function PUT(request: Request) {
  const auth = await requirePermission(request, "delivery:write");
  if (!auth.ok) return auth.response;

  let body: {
    regions?: DeliveryRegionRule[];
    couriers?: CourierContactRule[];
  } = {};

  try {
    body = (await request.json()) as {
      regions?: DeliveryRegionRule[];
      couriers?: CourierContactRule[];
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const saved = await saveDeliverySettingsOnServer({
    regions: body.regions ?? [],
    couriers: body.couriers ?? [],
  });

  await recordAuditEvent({
    actor: auth.user,
    action: "delivery.updated",
    resource: "delivery",
    targetId: "settings",
    summary: `Updated delivery settings (${saved.regions.length} regions, ${saved.couriers.length} couriers)`,
  });

  return NextResponse.json({
    ok: true,
    source: saved.source,
    regions: saved.regions,
    couriers: saved.couriers,
  });
}
