import { getD1Drizzle } from "@/db";
import { courierContactsTable, deliveryZonesTable } from "@/db/schema";

export interface DeliveryRegionRule {
  id: string;
  region: string;
  fee: number;
  estimatedTime: string;
  active: boolean;
}

export interface CourierContactRule {
  id: string;
  name: string;
  phoneWhatsapp: string;
  coverageArea: string;
  notes: string;
}

export interface DeliveryStoreState {
  regions: DeliveryRegionRule[];
  couriers: CourierContactRule[];
}

let deliveryWriteQueue: Promise<void> = Promise.resolve();

async function readLocalDeliveryFile(): Promise<DeliveryStoreState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "delivery-store.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<DeliveryStoreState>;
    return {
      regions: Array.isArray(parsed.regions) ? parsed.regions : [],
      couriers: Array.isArray(parsed.couriers) ? parsed.couriers : [],
    };
  } catch {
    return { regions: [], couriers: [] };
  }
}

async function writeLocalDeliveryFile(
  state: DeliveryStoreState,
): Promise<void> {
  const run = async () => {
    try {
      const fsModName = "node:fs/promises";
      const pathModName = "node:path";
      const fs = (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ fsModName
      )) as typeof import("node:fs/promises");
      const path = (await import(
        /* webpackIgnore: true */ /* @vite-ignore */ pathModName
      )) as typeof import("node:path");

      const dirPath = path.join(process.cwd(), ".data");
      await fs.mkdir(dirPath, { recursive: true });
      await fs.writeFile(
        path.join(dirPath, "delivery-store.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge runtimes
    }
  };

  deliveryWriteQueue = deliveryWriteQueue.then(run, run);
  await deliveryWriteQueue;
}

export async function getDeliverySettingsFromServer(): Promise<{
  source: "d1" | "node-store";
  regions: DeliveryRegionRule[];
  couriers: CourierContactRule[];
}> {
  const db = await getD1Drizzle();
  if (db) {
    try {
      const [zoneRows, courierRows] = await Promise.all([
        db.select().from(deliveryZonesTable),
        db.select().from(courierContactsTable),
      ]);

      return {
        source: "d1",
        regions: zoneRows.map((row) => ({
          id: row.id,
          region: row.name,
          fee: Number(row.feeGhs || 0),
          estimatedTime: row.estimatedWindow || "1–3 business days",
          active: Boolean(row.active),
        })),
        couriers: courierRows.map((row) => ({
          id: row.id,
          name: row.name,
          phoneWhatsapp: row.phoneWhatsapp,
          coverageArea: row.coverageArea,
          notes: row.notes || "",
        })),
      };
    } catch {
      // Fall back to local node store if D1 tables aren't migrated yet
    }
  }

  const local = await readLocalDeliveryFile();
  return {
    source: "node-store",
    regions: local.regions,
    couriers: local.couriers,
  };
}

export async function saveDeliverySettingsOnServer(
  next: DeliveryStoreState,
): Promise<{
  source: "d1" | "node-store";
  regions: DeliveryRegionRule[];
  couriers: CourierContactRule[];
}> {
  const cleanRegions: DeliveryRegionRule[] = (
    Array.isArray(next.regions) ? next.regions : []
  )
    .filter((r) => r && typeof r.region === "string" && r.region.trim().length > 0)
    .map((r) => ({
      id: r.id?.trim() || `reg-${crypto.randomUUID()}`,
      region: r.region.trim(),
      fee: Math.max(0, Number(Number(r.fee || 0).toFixed(2))),
      estimatedTime: (r.estimatedTime || "1–3 business days").trim(),
      active: Boolean(r.active),
    }));

  const cleanCouriers: CourierContactRule[] = (
    Array.isArray(next.couriers) ? next.couriers : []
  )
    .filter((c) => c && typeof c.name === "string" && c.name.trim().length > 0)
    .map((c) => ({
      id: c.id?.trim() || `cour-${crypto.randomUUID()}`,
      name: c.name.trim(),
      phoneWhatsapp: (c.phoneWhatsapp || "").trim(),
      coverageArea: (c.coverageArea || "").trim(),
      notes: (c.notes || "").trim(),
    }));

  const db = await getD1Drizzle();
  if (db) {
    try {
      await db.delete(deliveryZonesTable);
      if (cleanRegions.length > 0) {
        await db.insert(deliveryZonesTable).values(
          cleanRegions.map((r) => ({
            id: r.id,
            name: r.region,
            scope: r.region,
            areasJson: JSON.stringify([r.region]),
            feeGhs: r.fee,
            estimatedWindow: r.estimatedTime,
            freeDeliveryEligible: false,
            courierName: "",
            courierPhone: "",
            active: r.active,
            updatedAt: new Date().toISOString(),
          })),
        );
      }

      await db.delete(courierContactsTable);
      if (cleanCouriers.length > 0) {
        await db.insert(courierContactsTable).values(
          cleanCouriers.map((c) => ({
            id: c.id,
            name: c.name,
            phoneWhatsapp: c.phoneWhatsapp,
            coverageArea: c.coverageArea,
            notes: c.notes,
            createdAt: new Date().toISOString(),
          })),
        );
      }

      return { source: "d1", regions: cleanRegions, couriers: cleanCouriers };
    } catch {
      // Fall back to local file
    }
  }

  await writeLocalDeliveryFile({
    regions: cleanRegions,
    couriers: cleanCouriers,
  });

  return {
    source: "node-store",
    regions: cleanRegions,
    couriers: cleanCouriers,
  };
}
