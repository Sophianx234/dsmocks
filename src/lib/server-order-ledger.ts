import { desc, eq, or } from "drizzle-orm";
import type { OrderPaymentMethod } from "@/data/admin-orders";
import { getD1Drizzle } from "@/db";
import { customersTable, ordersTable, paymentsTable } from "@/db/schema";

export interface LedgerLineItem {
  productId: string;
  title: string;
  image: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface ServerOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  collectionSummary: string;
  itemsJson: string;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  paystackReference: string | null;
  paymentStatus: string;
  paidAt: string | null;
  status: string;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryRegion: string;
  deliveryCountry: string;
  deliveryPostalCode: string;
  deliveryLat: number;
  deliveryLng: number;
  landmarkNote: string;
  createdAt: string;
}

export interface ServerPaymentRow {
  id: string;
  orderId: string;
  orderNumber: string;
  reference: string;
  amount: number;
  amountSubunits: number;
  currency: string;
  channel: string;
  paymentMethodLabel: string;
  gatewayResponse: string;
  customerName: string;
  customerEmail: string;
  status: string;
  paidAt: string | null;
  createdAt: string;
}

export interface ServerCustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  region: string;
  ordersCount: number;
  totalSpent: number;
  avatarUrl: string;
  isNew: boolean;
  joinedDate: string;
}

interface LocalNodeLedgerState {
  orders: ServerOrderRow[];
  payments: ServerPaymentRow[];
  customers: ServerCustomerRow[];
}

const EMPTY_LEDGER: LocalNodeLedgerState = {
  orders: [],
  payments: [],
  customers: [],
};

// Serialize Node file writes within a single dev process to prevent concurrent write races
let writeQueue: Promise<void> = Promise.resolve();

async function readLocalNodeLedger(): Promise<LocalNodeLedgerState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "paystack-ledger.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalNodeLedgerState>;
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
    };
  } catch {
    return {
      orders: [...EMPTY_LEDGER.orders],
      payments: [...EMPTY_LEDGER.payments],
      customers: [...EMPTY_LEDGER.customers],
    };
  }
}

async function mutateLocalNodeLedger<T>(
  mutator: (state: LocalNodeLedgerState) => T,
): Promise<T> {
  let result!: T;
  const run = async () => {
    const state = await readLocalNodeLedger();
    result = mutator(state);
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
        path.join(dirPath, "paystack-ledger.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge sandboxes
    }
  };

  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

function deriveRegionSegment(country: string): string {
  const c = country.trim().toLowerCase();
  if (
    c.includes("united kingdom") ||
    c === "uk" ||
    c.includes("france") ||
    c.includes("germany") ||
    c.includes("netherlands") ||
    c.includes("italy")
  ) {
    return "Europe";
  }
  if (
    c.includes("japan") ||
    c.includes("singapore") ||
    c.includes("india") ||
    c.includes("uae") ||
    c.includes("china")
  ) {
    return "Asia";
  }
  return "Others";
}

export interface PendingOrderDraft {
  orderId: string;
  orderNumber: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  collectionSummary: string;
  items: LedgerLineItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryRegion: string;
  deliveryCountry: string;
  deliveryPostalCode: string;
  deliveryLat: number;
  deliveryLng: number;
  landmarkNote: string;
}

export async function recordPendingOrderOnServer(
  draft: PendingOrderDraft,
): Promise<{ persistedToD1: boolean }> {
  const nowIso = new Date().toISOString();
  const db = await getD1Drizzle();

  if (db) {
    try {
      await db.insert(ordersTable).values({
        id: draft.orderId,
        orderNumber: draft.orderNumber,
        customerName: draft.customerName,
        customerEmail: draft.customerEmail,
        customerPhone: draft.customerPhone,
        collectionSummary: draft.collectionSummary,
        itemsJson: JSON.stringify(draft.items),
        subtotal: draft.subtotal,
        shippingFee: draft.shippingFee,
        total: draft.total,
        paymentMethod: "Paystack •• 4821",
        paystackReference: draft.reference,
        paymentStatus: "Pending",
        status: "Order Placed",
        deliveryAddress: draft.deliveryAddress,
        deliveryCity: draft.deliveryCity,
        deliveryRegion: draft.deliveryRegion,
        deliveryCountry: draft.deliveryCountry,
        deliveryPostalCode: draft.deliveryPostalCode,
        deliveryLat: draft.deliveryLat,
        deliveryLng: draft.deliveryLng,
        landmarkNote: draft.landmarkNote,
        createdAt: nowIso,
      });
      return { persistedToD1: true };
    } catch {
      return { persistedToD1: false };
    }
  }

  await mutateLocalNodeLedger((ledger) => {
    const exists = ledger.orders.some(
      (o) =>
        o.paystackReference === draft.reference ||
        o.orderNumber === draft.orderNumber,
    );
    if (!exists) {
      ledger.orders.unshift({
        id: draft.orderId,
        orderNumber: draft.orderNumber,
        customerName: draft.customerName,
        customerEmail: draft.customerEmail,
        customerPhone: draft.customerPhone,
        collectionSummary: draft.collectionSummary,
        itemsJson: JSON.stringify(draft.items),
        subtotal: draft.subtotal,
        shippingFee: draft.shippingFee,
        total: draft.total,
        paymentMethod: "Paystack •• 4821",
        paystackReference: draft.reference,
        paymentStatus: "Pending",
        paidAt: null,
        status: "Order Placed",
        deliveryAddress: draft.deliveryAddress,
        deliveryCity: draft.deliveryCity,
        deliveryRegion: draft.deliveryRegion,
        deliveryCountry: draft.deliveryCountry,
        deliveryPostalCode: draft.deliveryPostalCode,
        deliveryLat: draft.deliveryLat,
        deliveryLng: draft.deliveryLng,
        landmarkNote: draft.landmarkNote,
        createdAt: nowIso,
      });
    }
  });

  return { persistedToD1: false };
}

export interface VerifiedPaymentSettlementInput {
  reference: string;
  isSuccess: boolean;
  amountMajor: number;
  amountSubunits: number;
  currency: string;
  channel: string;
  paymentMethodLabel: OrderPaymentMethod;
  gatewayResponse: string;
  paidAt: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  collectionSummary: string;
  items: LedgerLineItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  deliveryAddress: string;
  deliveryCity: string;
  deliveryRegion: string;
  deliveryCountry: string;
  deliveryPostalCode: string;
  deliveryLat: number;
  deliveryLng: number;
  landmarkNote: string;
}

/**
 * Idempotently records the Paystack payment transaction, marks the order as placed (`Paid` + `Processing`),
 * and updates/creates the customer profile in Cloudflare D1 (or the Node local server ledger).
 */
export async function recordVerifiedSettlementOnServer(
  input: VerifiedPaymentSettlementInput,
): Promise<{
  persistedToD1: boolean;
  orderId: string;
  orderNumber: string;
  paymentId: string;
}> {
  const nowIso = new Date().toISOString();
  const paymentStatus = input.isSuccess ? "Paid" : "Failed";
  const paidTimestamp = input.isSuccess ? input.paidAt || nowIso : null;
  const avatarImg = input.items[0]?.image || "/imgs/products/p-3.jpg";
  const locationLabel = `${input.deliveryAddress}, ${input.deliveryCity}, ${input.deliveryCountry}`;
  const regionSegment = deriveRegionSegment(input.deliveryCountry);

  const db = await getD1Drizzle();

  if (db) {
    // 1. Check if this Paystack reference was already recorded as Paid (prevents Webhook + Verify double-counting)
    const existingPayments = await db
      .select()
      .from(paymentsTable)
      .where(eq(paymentsTable.reference, input.reference))
      .limit(1);

    const existingOrders = await db
      .select()
      .from(ordersTable)
      .where(
        or(
          eq(ordersTable.paystackReference, input.reference),
          eq(ordersTable.orderNumber, input.orderNumber),
        ),
      )
      .limit(1);

    const alreadyCountedAsPaid =
      existingPayments[0]?.status === "Paid" ||
      existingOrders[0]?.paymentStatus === "Paid";

    const resolvedOrderId = existingOrders[0]?.id || input.orderId;
    const resolvedOrderNumber =
      existingOrders[0]?.orderNumber || input.orderNumber;
    const resolvedPaymentId =
      existingPayments[0]?.id || `pay-${crypto.randomUUID()}`;

    // 2. Upsert Order record
    if (existingOrders.length > 0) {
      await db
        .update(ordersTable)
        .set({
          paymentStatus,
          paymentMethod: input.paymentMethodLabel,
          paystackReference: input.reference,
          paidAt: paidTimestamp,
          status: input.isSuccess ? "Order Placed" : existingOrders[0].status,
        })
        .where(eq(ordersTable.id, existingOrders[0].id));
    } else {
      await db.insert(ordersTable).values({
        id: resolvedOrderId,
        orderNumber: resolvedOrderNumber,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        collectionSummary: input.collectionSummary,
        itemsJson: JSON.stringify(input.items),
        subtotal: input.subtotal,
        shippingFee: input.shippingFee,
        total: input.total,
        paymentMethod: input.paymentMethodLabel,
        paystackReference: input.reference,
        paymentStatus,
        paidAt: paidTimestamp,
        status: "Order Placed",
        deliveryAddress: input.deliveryAddress,
        deliveryCity: input.deliveryCity,
        deliveryRegion: input.deliveryRegion,
        deliveryCountry: input.deliveryCountry,
        deliveryPostalCode: input.deliveryPostalCode,
        deliveryLat: input.deliveryLat,
        deliveryLng: input.deliveryLng,
        landmarkNote: input.landmarkNote,
        createdAt: paidTimestamp || nowIso,
      });
    }

    // 3. Upsert Payment record in `payments` table
    if (existingPayments.length > 0) {
      await db
        .update(paymentsTable)
        .set({
          status: paymentStatus,
          channel: input.channel,
          paymentMethodLabel: input.paymentMethodLabel,
          gatewayResponse: input.gatewayResponse,
          paidAt: paidTimestamp,
        })
        .where(eq(paymentsTable.id, existingPayments[0].id));
    } else {
      await db.insert(paymentsTable).values({
        id: resolvedPaymentId,
        orderId: resolvedOrderId,
        orderNumber: resolvedOrderNumber,
        reference: input.reference,
        amount: input.total,
        amountSubunits: input.amountSubunits,
        currency: input.currency,
        channel: input.channel,
        paymentMethodLabel: input.paymentMethodLabel,
        gatewayResponse: input.gatewayResponse,
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        status: paymentStatus,
        paidAt: paidTimestamp,
        createdAt: paidTimestamp || nowIso,
      });
    }

    // 4. Upsert Customer spend & order count once per successful payment
    if (input.isSuccess && !alreadyCountedAsPaid && input.customerEmail) {
      const existingCustomers = await db
        .select()
        .from(customersTable)
        .where(
          eq(customersTable.email, input.customerEmail.trim().toLowerCase()),
        )
        .limit(1);

      if (existingCustomers.length > 0) {
        const cust = existingCustomers[0];
        await db
          .update(customersTable)
          .set({
            name: input.customerName || cust.name,
            phone: input.customerPhone || cust.phone,
            location: locationLabel,
            ordersCount: cust.ordersCount + 1,
            totalSpent: Number((cust.totalSpent + input.total).toFixed(2)),
          })
          .where(eq(customersTable.id, cust.id));
      } else {
        await db.insert(customersTable).values({
          id: `cust-${crypto.randomUUID()}`,
          name: input.customerName,
          email: input.customerEmail.trim().toLowerCase(),
          phone: input.customerPhone,
          location: locationLabel,
          region: regionSegment,
          ordersCount: 1,
          totalSpent: Number(input.total.toFixed(2)),
          avatarUrl: avatarImg,
          isNew: true,
          joinedDate: paidTimestamp || nowIso,
        });
      }
    }

    return {
      persistedToD1: true,
      orderId: resolvedOrderId,
      orderNumber: resolvedOrderNumber,
      paymentId: resolvedPaymentId,
    };
  }

  // Node local server ledger path (used during `pnpm run dev` + ngrok)
  return mutateLocalNodeLedger((ledger) => {
    const existingPayIdx = ledger.payments.findIndex(
      (p) => p.reference === input.reference,
    );
    const existingOrdIdx = ledger.orders.findIndex(
      (o) =>
        o.paystackReference === input.reference ||
        o.orderNumber === input.orderNumber,
    );

    const alreadyCountedAsPaid =
      (existingPayIdx >= 0 &&
        ledger.payments[existingPayIdx].status === "Paid") ||
      (existingOrdIdx >= 0 &&
        ledger.orders[existingOrdIdx].paymentStatus === "Paid");

    const resolvedOrderId =
      existingOrdIdx >= 0 ? ledger.orders[existingOrdIdx].id : input.orderId;
    const resolvedOrderNumber =
      existingOrdIdx >= 0
        ? ledger.orders[existingOrdIdx].orderNumber
        : input.orderNumber;
    const resolvedPaymentId =
      existingPayIdx >= 0
        ? ledger.payments[existingPayIdx].id
        : `pay-${crypto.randomUUID()}`;

    const orderRecord: ServerOrderRow = {
      id: resolvedOrderId,
      orderNumber: resolvedOrderNumber,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      collectionSummary: input.collectionSummary,
      itemsJson: JSON.stringify(input.items),
      subtotal: input.subtotal,
      shippingFee: input.shippingFee,
      total: input.total,
      paymentMethod: input.paymentMethodLabel,
      paystackReference: input.reference,
      paymentStatus,
      paidAt: paidTimestamp,
      status: "Processing",
      deliveryAddress: input.deliveryAddress,
      deliveryCity: input.deliveryCity,
      deliveryRegion: input.deliveryRegion,
      deliveryCountry: input.deliveryCountry,
      deliveryPostalCode: input.deliveryPostalCode,
      deliveryLat: input.deliveryLat,
      deliveryLng: input.deliveryLng,
      landmarkNote: input.landmarkNote,
      createdAt:
        existingOrdIdx >= 0
          ? ledger.orders[existingOrdIdx].createdAt
          : paidTimestamp || nowIso,
    };

    if (existingOrdIdx >= 0) {
      ledger.orders[existingOrdIdx] = orderRecord;
    } else {
      ledger.orders.unshift(orderRecord);
    }

    const paymentRecord: ServerPaymentRow = {
      id: resolvedPaymentId,
      orderId: resolvedOrderId,
      orderNumber: resolvedOrderNumber,
      reference: input.reference,
      amount: input.total,
      amountSubunits: input.amountSubunits,
      currency: input.currency,
      channel: input.channel,
      paymentMethodLabel: input.paymentMethodLabel,
      gatewayResponse: input.gatewayResponse,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      status: paymentStatus,
      paidAt: paidTimestamp,
      createdAt:
        existingPayIdx >= 0
          ? ledger.payments[existingPayIdx].createdAt
          : paidTimestamp || nowIso,
    };

    if (existingPayIdx >= 0) {
      ledger.payments[existingPayIdx] = paymentRecord;
    } else {
      ledger.payments.unshift(paymentRecord);
    }

    if (input.isSuccess && !alreadyCountedAsPaid && input.customerEmail) {
      const normalizedEmail = input.customerEmail.trim().toLowerCase();
      const custIdx = ledger.customers.findIndex(
        (c) => c.email.toLowerCase() === normalizedEmail,
      );
      if (custIdx >= 0) {
        const existing = ledger.customers[custIdx];
        ledger.customers[custIdx] = {
          ...existing,
          name: input.customerName || existing.name,
          phone: input.customerPhone || existing.phone,
          location: locationLabel,
          ordersCount: existing.ordersCount + 1,
          totalSpent: Number((existing.totalSpent + input.total).toFixed(2)),
        };
      } else {
        ledger.customers.unshift({
          id: `cust-${crypto.randomUUID()}`,
          name: input.customerName,
          email: normalizedEmail,
          phone: input.customerPhone,
          location: locationLabel,
          region: regionSegment,
          ordersCount: 1,
          totalSpent: Number(input.total.toFixed(2)),
          avatarUrl: avatarImg,
          isNew: true,
          joinedDate: paidTimestamp || nowIso,
        });
      }
    }

    return {
      persistedToD1: false,
      orderId: resolvedOrderId,
      orderNumber: resolvedOrderNumber,
      paymentId: resolvedPaymentId,
    };
  });
}

export async function listPlacedOrdersFromServer(): Promise<{
  source: "d1" | "node-ledger";
  orders: ServerOrderRow[];
}> {
  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.paymentStatus, "Paid"))
      .orderBy(desc(ordersTable.createdAt))
      .limit(100);
    return { source: "d1", orders: rows };
  }

  const ledger = await readLocalNodeLedger();
  return {
    source: "node-ledger",
    orders: ledger.orders.filter((o) => o.paymentStatus === "Paid"),
  };
}

export async function listRecordedPaymentsFromServer(): Promise<{
  source: "d1" | "node-ledger";
  payments: ServerPaymentRow[];
}> {
  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(paymentsTable)
      .orderBy(desc(paymentsTable.createdAt))
      .limit(100);
    return { source: "d1", payments: rows };
  }

  const ledger = await readLocalNodeLedger();
  return {
    source: "node-ledger",
    payments: ledger.payments,
  };
}

export async function listRecordedCustomersFromServer(): Promise<{
  source: "d1" | "node-ledger";
  customers: ServerCustomerRow[];
}> {
  const db = await getD1Drizzle();
  if (db) {
    const rows = await db
      .select()
      .from(customersTable)
      .orderBy(desc(customersTable.joinedDate))
      .limit(100);
    return { source: "d1", customers: rows };
  }

  const ledger = await readLocalNodeLedger();
  return {
    source: "node-ledger",
    customers: ledger.customers,
  };
}

export async function updateOrderStatusOnServer(
  orderIdOrNumber: string,
  nextStatus: string,
): Promise<{ ok: boolean; source: "d1" | "node-ledger" }> {
  const trimmedId = orderIdOrNumber.trim();
  const bareNumber = trimmedId.replace(/^#/, "");
  const hashNumber = `#${bareNumber}`;

  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(ordersTable)
      .set({ status: nextStatus })
      .where(
        or(
          eq(ordersTable.id, trimmedId),
          eq(ordersTable.orderNumber, trimmedId),
          eq(ordersTable.orderNumber, hashNumber),
        ),
      );
    return { ok: true, source: "d1" };
  }

  await mutateLocalNodeLedger((ledger) => {
    const idx = ledger.orders.findIndex(
      (o) =>
        o.id === trimmedId ||
        o.orderNumber === trimmedId ||
        o.orderNumber === hashNumber,
    );
    if (idx >= 0) {
      ledger.orders[idx] = {
        ...ledger.orders[idx],
        status: nextStatus,
      };
    }
    return undefined;
  });

  return { ok: true, source: "node-ledger" };
}

export async function deleteOrderOnServer(
  orderIdOrNumber: string,
): Promise<{ ok: boolean; source: "d1" | "node-ledger" }> {
  const trimmedId = orderIdOrNumber.trim();
  const bareNumber = trimmedId.replace(/^#/, "");
  const hashNumber = `#${bareNumber}`;

  const db = await getD1Drizzle();
  if (db) {
    await db
      .delete(ordersTable)
      .where(
        or(
          eq(ordersTable.id, trimmedId),
          eq(ordersTable.orderNumber, trimmedId),
          eq(ordersTable.orderNumber, hashNumber),
        ),
      );
    return { ok: true, source: "d1" };
  }

  await mutateLocalNodeLedger((ledger) => {
    ledger.orders = ledger.orders.filter(
      (o) =>
        o.id !== trimmedId &&
        o.orderNumber !== trimmedId &&
        o.orderNumber !== hashNumber,
    );
    return undefined;
  });

  return { ok: true, source: "node-ledger" };
}

export async function deleteCustomerOnServer(
  idOrEmail: string,
): Promise<{ ok: boolean; source: "d1" | "node-ledger" }> {
  const target = idOrEmail.trim();
  const targetLower = target.toLowerCase();

  const db = await getD1Drizzle();
  if (db) {
    await db
      .delete(customersTable)
      .where(
        or(
          eq(customersTable.id, target),
          eq(customersTable.email, targetLower),
        ),
      );
    return { ok: true, source: "d1" };
  }

  await mutateLocalNodeLedger((ledger) => {
    ledger.customers = ledger.customers.filter(
      (c) => c.id !== target && c.email.toLowerCase() !== targetLower,
    );
    return undefined;
  });

  return { ok: true, source: "node-ledger" };
}
