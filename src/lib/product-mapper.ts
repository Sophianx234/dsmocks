import { DETAIL_COLOR_OPTIONS, DETAIL_SIZES } from "@/data/product-details";
import {
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
  type BeyondCompareConfig,
  type DetailSizeCode,
  type ProductCategory,
  type ProductColorName,
  type ProductDetailColorOption,
  type ProductItem,
  type StandardSize,
} from "@/data/products";
import type { productsTable } from "@/db/schema";

export type D1ProductRow = typeof productsTable.$inferSelect;

function safeParseArray<T>(rawJson: string | null | undefined, fallback: T[]): T[] {
  if (!rawJson) return fallback;
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function safeParseObject<T>(
  rawJson: string | null | undefined,
  fallback: T | undefined,
): T | undefined {
  if (!rawJson) return fallback;
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function mapD1RowToProductItem(row: D1ProductRow): ProductItem {
  const category: ProductCategory = PRODUCT_CATEGORIES.includes(
    row.category as ProductCategory,
  )
    ? (row.category as ProductCategory)
    : "Men's Smocks";

  const gallery = safeParseArray<string>(row.galleryJson, [
    row.primaryImageUrl,
  ]);

  const rawColors = safeParseArray<ProductDetailColorOption | string>(
    row.colorsJson,
    [...DETAIL_COLOR_OPTIONS],
  );
  const detailColors: ProductDetailColorOption[] = rawColors.map((entry) => {
    if (typeof entry === "string") {
      const preset = DETAIL_COLOR_OPTIONS.find(
        (c) => c.name.toLowerCase() === entry.toLowerCase(),
      );
      return preset ?? { name: entry, hex: "#284163" };
    }
    return entry;
  });

  const detailSizes = safeParseArray<DetailSizeCode>(row.sizesJson, [
    ...DETAIL_SIZES,
  ]);
  const standardSizes: StandardSize[] = detailSizes.filter((s): s is StandardSize =>
    STANDARD_SIZES.includes(s as StandardSize),
  );

  const tags = safeParseArray<string>(row.tagsJson, []);
  const craftHighlights = safeParseArray<string>(row.craftHighlightsJson, []);
  const detailsBullets = safeParseArray<string>(row.detailsBulletsJson, []);
  const sizeAndFitBullets = safeParseArray<string>(
    row.sizeAndFitBulletsJson,
    [],
  );
  const careBullets = safeParseArray<string>(row.careBulletsJson, []);
  const beyondCompare = safeParseObject<BeyondCompareConfig>(
    row.beyondCompareJson,
    undefined,
  );

  const roundedStars = Math.min(
    5,
    Math.max(1, Math.round(row.rating || 5)),
  ) as 1 | 2 | 3 | 4 | 5;

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    title: row.title,
    image: row.primaryImageUrl || gallery[0] || "/imgs/products/p-3.jpg",
    gallery,
    badge:
      row.badge === "Hot" || row.badge === "Sale" ? row.badge : undefined,
    rating: roundedStars,
    reviewScore: row.rating || 4.8,
    reviewCount: row.reviewCount ?? 0,
    price: `£${Number(row.price).toFixed(2)}`,
    numericPrice: Number(row.price),
    originalPrice:
      typeof row.compareAtPrice === "number" && row.compareAtPrice > 0
        ? `£${Number(row.compareAtPrice).toFixed(2)}`
        : undefined,
    swatches: detailColors.map((c) => ({ name: c.name, hex: c.hex })),
    detailColors,
    detailSizes,
    tags: tags.length > 0 ? tags : undefined,
    stock: row.stock,
    tabs: ["New Arrivals", "Best Seller"],
    category,
    sizes: standardSizes.length > 0 ? standardSizes : ["M", "L", "XL"],
    colors: ["Indigo"] as readonly ProductColorName[],
    description:
      row.shortDescription ||
      "Hand-loomed on narrow traditional strip looms in Northern Ghana from breathable cotton.",
    descriptionHeadline: row.descriptionHeadline || undefined,
    descriptionHtml: row.descriptionHtml || undefined,
    craftHighlights: craftHighlights.length > 0 ? craftHighlights : undefined,
    detailsBullets: detailsBullets.length > 0 ? detailsBullets : undefined,
    sizeAndFitBullets:
      sizeAndFitBullets.length > 0 ? sizeAndFitBullets : undefined,
    careBullets: careBullets.length > 0 ? careBullets : undefined,
    beyondCompare:
      beyondCompare && typeof beyondCompare.boutiquePrice === "number"
        ? beyondCompare
        : undefined,
    popularity: 95,
    arrivalOrder: 0,
  };
}
