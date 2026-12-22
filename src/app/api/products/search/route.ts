import { NextResponse } from "next/server";
import {
  getProductHrefSlug,
  type ProductItem,
} from "@/data/products";
import { mapD1RowToProductItem } from "@/lib/product-mapper";
import { listProductsFromServer } from "@/lib/server-product-store";

function scoreProduct(product: ProductItem, queryLower: string): number {
  const titleLower = product.title.toLowerCase();
  const categoryLower = product.category.toLowerCase();
  const descLower = (product.description || "").toLowerCase();
  const tagsText = (product.tags || []).join(" ").toLowerCase();
  const colorsText = (product.colors || []).join(" ").toLowerCase();
  const skuLower = (product.sku || "").toLowerCase();

  if (titleLower.startsWith(queryLower)) return 100;
  if (titleLower.includes(queryLower)) return 80;
  if (categoryLower.includes(queryLower)) return 60;
  if (skuLower && skuLower.includes(queryLower)) return 55;
  if (tagsText.includes(queryLower)) return 50;
  if (colorsText.includes(queryLower)) return 40;
  if (descLower.includes(queryLower)) return 25;
  return 0;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawQuery = (url.searchParams.get("q") || "").trim();
  const rawLimit = Number(url.searchParams.get("limit") || "8");
  const limit = Number.isFinite(rawLimit)
    ? Math.min(20, Math.max(1, Math.round(rawLimit)))
    : 8;

  if (!rawQuery) {
    return NextResponse.json({
      query: "",
      total: 0,
      products: [],
    });
  }

  const queryLower = rawQuery.toLowerCase();
  const { products: dbRows } = await listProductsFromServer();
  const bySlug = new Map<string, ProductItem>();

  for (const row of dbRows) {
    if (row.status === "Non Active" || row.visibility === "Hidden") {
      continue;
    }
    const mapped = mapD1RowToProductItem(row);
    bySlug.set(getProductHrefSlug(mapped), mapped);
  }

  const ranked = Array.from(bySlug.values())
    .map((product) => ({
      product,
      score: scoreProduct(product, queryLower),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.product.popularity - a.product.popularity;
    });

  return NextResponse.json({
    query: rawQuery,
    total: ranked.length,
    products: ranked.slice(0, limit).map((entry) => entry.product),
  });
}
