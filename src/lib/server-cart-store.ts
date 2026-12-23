import { eq } from "drizzle-orm";
import { getD1Drizzle } from "@/db";
import { userCartsTable } from "@/db/schema";
import type { CartLineItem } from "@/data/cart-store";
import {
  STANDARD_SIZES,
  type ProductColorName,
  type StandardSize,
} from "@/data/products";

export interface StoredUserCart {
  userId: string;
  items: CartLineItem[];
  updatedAt: string;
}

interface LocalCartsFileState {
  carts: Record<string, { items: CartLineItem[]; updatedAt: string }>;
}

const MAX_CART_ITEMS = 100;
let cartWriteQueue: Promise<void> = Promise.resolve();

function isValidCartItem(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    typeof record.productId === "string" &&
    typeof record.title === "string" &&
    typeof record.image === "string" &&
    typeof record.unitPrice === "number" &&
    Number.isFinite(record.unitPrice)
  );
}

export function sanitizeCartItems(raw: unknown): CartLineItem[] {
  if (!Array.isArray(raw)) return [];
  const sanitized: CartLineItem[] = [];

  for (const entry of raw.slice(0, MAX_CART_ITEMS)) {
    if (!isValidCartItem(entry)) continue;

    const rawSize = typeof entry.size === "string" ? entry.size : "L";
    const size: StandardSize = STANDARD_SIZES.includes(rawSize as StandardSize)
      ? (rawSize as StandardSize)
      : "L";

    const rawColor =
      typeof entry.color === "string" && entry.color.trim()
        ? entry.color.trim()
        : "Indigo";

    const rawQty =
      typeof entry.quantity === "number" && Number.isFinite(entry.quantity)
        ? Math.round(entry.quantity)
        : 1;

    const rawUnitPrice =
      typeof entry.unitPrice === "number" && Number.isFinite(entry.unitPrice)
        ? entry.unitPrice
        : 0;

    sanitized.push({
      id: String(entry.id).slice(0, 160),
      productId: String(entry.productId).slice(0, 160),
      tag:
        typeof entry.tag === "string" && entry.tag.trim()
          ? entry.tag.trim().slice(0, 40)
          : "HERITAGE",
      title: String(entry.title).slice(0, 180),
      image: String(entry.image).slice(0, 400),
      color: rawColor.slice(0, 60) as ProductColorName,
      size,
      unitPrice: Math.max(0, Number(rawUnitPrice.toFixed(2))),
      quantity: Math.min(99, Math.max(1, rawQty)),
      selected: Boolean(entry.selected),
      saved: Boolean(entry.saved),
      inCart: entry.inCart !== false,
    });
  }

  return sanitized;
}

function getLineKey(item: CartLineItem): string {
  return `${item.productId}::${item.size}::${item.color}`.toLowerCase();
}

export function mergeCartItems(
  serverItems: readonly CartLineItem[],
  localItems: readonly CartLineItem[],
): CartLineItem[] {
  const mergedMap = new Map<string, CartLineItem>();

  for (const item of serverItems) {
    mergedMap.set(getLineKey(item), { ...item });
  }

  for (const item of localItems) {
    const key = getLineKey(item);
    const existing = mergedMap.get(key);
    if (!existing) {
      mergedMap.set(key, { ...item });
    } else {
      const mergedInCart = existing.inCart !== false || item.inCart !== false;
      mergedMap.set(key, {
        ...existing,
        quantity: Math.min(99, Math.max(existing.quantity, item.quantity)),
        selected: existing.selected || item.selected,
        saved: existing.saved || item.saved,
        inCart: mergedInCart,
      });
    }
  }

  return Array.from(mergedMap.values()).slice(0, MAX_CART_ITEMS);
}

async function readLocalCartsFile(): Promise<LocalCartsFileState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "user-carts.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalCartsFileState>;
    return {
      carts:
        parsed.carts && typeof parsed.carts === "object" ? parsed.carts : {},
    };
  } catch {
    return { carts: {} };
  }
}

async function writeLocalCart(
  userId: string,
  items: CartLineItem[],
  updatedAt: string,
): Promise<void> {
  const run = async () => {
    const state = await readLocalCartsFile();
    state.carts[userId] = { items, updatedAt };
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
        path.join(dirPath, "user-carts.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge runtimes
    }
  };

  cartWriteQueue = cartWriteQueue.then(run, run);
  await cartWriteQueue;
}

export async function getUserCart(
  userId: string,
): Promise<StoredUserCart | null> {
  const d1 = await getD1Drizzle();
  if (d1) {
    try {
      const rows = await d1
        .select()
        .from(userCartsTable)
        .where(eq(userCartsTable.userId, userId))
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      let parsedItems: unknown = [];
      try {
        parsedItems = JSON.parse(row.itemsJson);
      } catch {
        parsedItems = [];
      }

      return {
        userId: row.userId,
        items: sanitizeCartItems(parsedItems),
        updatedAt: row.updatedAt,
      };
    } catch {
      // Fall back to local file if D1 table isn't migrated yet
    }
  }

  const localState = await readLocalCartsFile();
  const entry = localState.carts[userId];
  if (!entry) return null;

  return {
    userId,
    items: sanitizeCartItems(entry.items),
    updatedAt: entry.updatedAt,
  };
}

export async function saveUserCart(
  userId: string,
  rawItems: unknown,
): Promise<StoredUserCart> {
  const items = sanitizeCartItems(rawItems);
  const itemsJson = JSON.stringify(items);
  const updatedAt = new Date().toISOString();

  const d1 = await getD1Drizzle();
  if (d1) {
    try {
      await d1
        .insert(userCartsTable)
        .values({
          userId,
          itemsJson,
          updatedAt,
        })
        .onConflictDoUpdate({
          target: userCartsTable.userId,
          set: {
            itemsJson,
            updatedAt,
          },
        });

      return { userId, items, updatedAt };
    } catch {
      // Fall back to local file if D1 table isn't migrated yet
    }
  }

  await writeLocalCart(userId, items, updatedAt);
  return { userId, items, updatedAt };
}
