import { desc, eq } from "drizzle-orm";
import { getD1Drizzle } from "@/db";
import { productsTable } from "@/db/schema";
import type { D1ProductRow } from "@/lib/product-mapper";

interface LocalProductsFileState {
  products: D1ProductRow[];
}

let productWriteQueue: Promise<void> = Promise.resolve();

async function readLocalProductsFile(): Promise<LocalProductsFileState> {
  try {
    const fsModName = "node:fs/promises";
    const pathModName = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsModName
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathModName
    )) as typeof import("node:path");

    const filePath = path.join(process.cwd(), ".data", "products-store.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalProductsFileState>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : [],
    };
  } catch {
    return { products: [] };
  }
}

async function mutateLocalProductsFile<T>(
  mutator: (state: LocalProductsFileState) => T,
): Promise<T> {
  let result!: T;
  const run = async () => {
    const state = await readLocalProductsFile();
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
        path.join(dirPath, "products-store.json"),
        JSON.stringify(state, null, 2),
        "utf8",
      );
    } catch {
      // Ignore write failures in read-only edge runtimes
    }
  };

  productWriteQueue = productWriteQueue.then(run, run);
  await productWriteQueue;
  return result;
}

export async function listProductsFromServer(): Promise<{
  source: "d1" | "node-store";
  products: D1ProductRow[];
}> {
  const db = await getD1Drizzle();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(productsTable)
        .orderBy(desc(productsTable.createdAt));
      return { source: "d1", products: rows };
    } catch {
      // Fall back to local node store if D1 table isn't migrated yet
    }
  }

  const state = await readLocalProductsFile();
  return { source: "node-store", products: state.products };
}

export async function getProductBySlugOrIdFromServer(
  slugOrId: string,
): Promise<D1ProductRow | null> {
  const target = slugOrId.trim().toLowerCase();
  if (!target) return null;

  const db = await getD1Drizzle();
  if (db) {
    try {
      const bySlug = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.slug, target))
        .limit(1);
      if (bySlug[0]) return bySlug[0];

      const byId = await db
        .select()
        .from(productsTable)
        .where(eq(productsTable.id, slugOrId.trim()))
        .limit(1);
      if (byId[0]) return byId[0];
    } catch {
      // Fall back to local node store
    }
  }

  const state = await readLocalProductsFile();
  return (
    state.products.find(
      (row) =>
        row.slug.toLowerCase() === target || row.id.toLowerCase() === target,
    ) ?? null
  );
}

export async function insertProductOnServer(
  record: D1ProductRow,
): Promise<{ source: "d1" | "node-store"; product: D1ProductRow }> {
  const db = await getD1Drizzle();
  if (db) {
    await db.insert(productsTable).values(record);
    return { source: "d1", product: record };
  }

  await mutateLocalProductsFile((state) => {
    state.products.unshift(record);
    return undefined;
  });
  return { source: "node-store", product: record };
}

export async function updateProductOnServer(
  slugOrId: string,
  patch: Partial<D1ProductRow>,
): Promise<{ source: "d1" | "node-store"; product: D1ProductRow | null }> {
  const target = slugOrId.trim().toLowerCase();
  const db = await getD1Drizzle();
  if (db) {
    const existing = await getProductBySlugOrIdFromServer(slugOrId);
    if (!existing) return { source: "d1", product: null };
    const updated: D1ProductRow = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await db
      .update(productsTable)
      .set(updated)
      .where(eq(productsTable.id, existing.id));
    return { source: "d1", product: updated };
  }

  const updatedLocal = await mutateLocalProductsFile((state) => {
    const idx = state.products.findIndex(
      (row) =>
        row.slug.toLowerCase() === target || row.id.toLowerCase() === target,
    );
    if (idx < 0) return null;
    const next: D1ProductRow = {
      ...state.products[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    state.products[idx] = next;
    return next;
  });

  return { source: "node-store", product: updatedLocal };
}

export async function deleteProductOnServer(
  slugOrId: string,
): Promise<{ ok: boolean; source: "d1" | "node-store" }> {
  const target = slugOrId.trim().toLowerCase();
  const db = await getD1Drizzle();
  if (db) {
    const existing = await getProductBySlugOrIdFromServer(slugOrId);
    if (!existing) return { ok: false, source: "d1" };
    await db.delete(productsTable).where(eq(productsTable.id, existing.id));
    return { ok: true, source: "d1" };
  }

  const deleted = await mutateLocalProductsFile((state) => {
    const before = state.products.length;
    state.products = state.products.filter(
      (row) =>
        row.slug.toLowerCase() !== target && row.id.toLowerCase() !== target,
    );
    return state.products.length < before;
  });

  return { ok: deleted, source: "node-store" };
}
