import { eq } from "drizzle-orm";
import { PRODUCT_CATEGORIES } from "@/data/products";
import { getD1Drizzle } from "@/db";
import { productsTable, storeSettingsTable } from "@/db/schema";

const SETTINGS_KEY = "product_categories";

const DEFAULT_CATEGORIES: string[] = [...PRODUCT_CATEGORIES];

function normalizeCategoryName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

async function readLocalCategoriesFile(): Promise<string[] | null> {
  try {
    const fsMod = "node:fs/promises";
    const pathMod = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsMod
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathMod
    )) as typeof import("node:path");
    const filePath = path.join(process.cwd(), ".data", "categories-store.json");
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is string =>
          typeof item === "string" && item.trim().length > 0,
      );
    }
    return null;
  } catch {
    return null;
  }
}

async function writeLocalCategoriesFile(categories: string[]): Promise<void> {
  try {
    const fsMod = "node:fs/promises";
    const pathMod = "node:path";
    const fs = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ fsMod
    )) as typeof import("node:fs/promises");
    const path = (await import(
      /* webpackIgnore: true */ /* @vite-ignore */ pathMod
    )) as typeof import("node:path");
    const dirPath = path.join(process.cwd(), ".data");
    await fs.mkdir(dirPath, { recursive: true });
    await fs.writeFile(
      path.join(dirPath, "categories-store.json"),
      JSON.stringify(categories, null, 2),
      "utf8",
    );
  } catch {
    // Ignore on Cloudflare Workers without local filesystem
  }
}

export async function listCategoriesFromServer(): Promise<{
  categories: string[];
  counts: Record<string, number>;
  source: "d1" | "node-file";
}> {
  const db = await getD1Drizzle();
  let categories: string[] | null = null;
  const counts: Record<string, number> = {};
  let source: "d1" | "node-file" = "node-file";

  if (db) {
    source = "d1";
    try {
      const [settingRows, productRows] = await Promise.all([
        db
          .select()
          .from(storeSettingsTable)
          .where(eq(storeSettingsTable.key, SETTINGS_KEY))
          .limit(1),
        db.select({ category: productsTable.category }).from(productsTable),
      ]);

      if (settingRows.length > 0 && settingRows[0].valueJson) {
        const parsed = JSON.parse(settingRows[0].valueJson) as unknown;
        if (Array.isArray(parsed)) {
          categories = parsed.filter(
            (item): item is string =>
              typeof item === "string" && item.trim().length > 0,
          );
        }
      }

      for (const row of productRows) {
        const cat = (row.category || "").trim();
        if (!cat) continue;
        counts[cat] = (counts[cat] ?? 0) + 1;
      }
    } catch {
      // Fall back cleanly if query fails
    }
  } else {
    categories = await readLocalCategoriesFile();
  }

  const baseList =
    categories && categories.length > 0 ? categories : [...DEFAULT_CATEGORIES];

  // Ensure any category currently assigned to a product is also listed
  const seen = new Set(baseList.map((c) => c.toLowerCase()));
  for (const cat of Object.keys(counts)) {
    if (!seen.has(cat.toLowerCase())) {
      baseList.push(cat);
      seen.add(cat.toLowerCase());
    }
  }

  return { categories: baseList, counts, source };
}

async function saveCategoriesList(categories: string[]): Promise<void> {
  const db = await getD1Drizzle();
  if (db) {
    await db
      .insert(storeSettingsTable)
      .values({
        key: SETTINGS_KEY,
        valueJson: JSON.stringify(categories),
        updatedAt: new Date().toISOString(),
      })
      .onConflictDoUpdate({
        target: storeSettingsTable.key,
        set: {
          valueJson: JSON.stringify(categories),
          updatedAt: new Date().toISOString(),
        },
      });
    return;
  }
  await writeLocalCategoriesFile(categories);
}

export async function addCategoryOnServer(
  rawName: string,
): Promise<{ ok: boolean; categories: string[]; error?: string }> {
  const name = normalizeCategoryName(rawName);
  if (!name || name.length < 2) {
    return {
      ok: false,
      categories: [],
      error: "Category name must be at least 2 characters.",
    };
  }

  const { categories } = await listCategoriesFromServer();
  if (categories.some((c) => c.toLowerCase() === name.toLowerCase())) {
    return {
      ok: false,
      categories,
      error: `"${name}" already exists.`,
    };
  }

  const next = [...categories, name];
  await saveCategoriesList(next);
  return { ok: true, categories: next };
}

export async function renameCategoryOnServer(
  rawOldName: string,
  rawNewName: string,
): Promise<{ ok: boolean; categories: string[]; error?: string }> {
  const oldName = normalizeCategoryName(rawOldName);
  const newName = normalizeCategoryName(rawNewName);

  if (!oldName || !newName || newName.length < 2) {
    return {
      ok: false,
      categories: [],
      error: "Enter a valid new category name.",
    };
  }

  const { categories } = await listCategoriesFromServer();
  const idx = categories.findIndex(
    (c) => c.toLowerCase() === oldName.toLowerCase(),
  );
  if (idx === -1) {
    return { ok: false, categories, error: "Category not found." };
  }

  if (
    oldName.toLowerCase() !== newName.toLowerCase() &&
    categories.some((c) => c.toLowerCase() === newName.toLowerCase())
  ) {
    return {
      ok: false,
      categories,
      error: `"${newName}" already exists.`,
    };
  }

  const actualOld = categories[idx];
  const next = [...categories];
  next[idx] = newName;
  await saveCategoriesList(next);

  // Safely update all products assigned to the renamed category in D1
  const db = await getD1Drizzle();
  if (db) {
    await db
      .update(productsTable)
      .set({ category: newName, updatedAt: new Date().toISOString() })
      .where(eq(productsTable.category, actualOld));
  }

  return { ok: true, categories: next };
}

export async function deleteCategoryOnServer(
  rawName: string,
): Promise<{ ok: boolean; categories: string[]; status?: number; error?: string }> {
  const name = normalizeCategoryName(rawName);
  if (!name) {
    return { ok: false, categories: [], status: 400, error: "Category name required." };
  }

  const { categories, counts } = await listCategoriesFromServer();
  const match = categories.find((c) => c.toLowerCase() === name.toLowerCase());
  if (!match) {
    return { ok: false, categories, status: 404, error: "Category not found." };
  }

  const count = counts[match] ?? 0;
  if (count > 0) {
    return {
      ok: false,
      categories,
      status: 409,
      error: `Cannot delete "${match}" because ${count} ${count === 1 ? "product uses" : "products use"} it.`,
    };
  }

  const next = categories.filter((c) => c !== match);
  await saveCategoriesList(next);
  return { ok: true, categories: next };
}
