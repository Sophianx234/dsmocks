import { eq, or } from "drizzle-orm";
import type { Metadata } from "next";
import { AdminEditProductLoader } from "@/components/admin-edit-product-loader";
import type {
  InitialEditProductPayload,
  ProductVisibilityMode,
} from "@/components/admin-new-product-view";
import { resolveAdminProductForEdit } from "@/data/admin-products";
import {
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
  type ProductCategory,
  type StandardSize,
} from "@/data/products";
import { getD1Drizzle } from "@/db";
import { productsTable } from "@/db/schema";
import { mapD1RowToProductItem } from "@/lib/product-mapper";

async function loadD1EditPayload(
  slugOrId: string,
): Promise<InitialEditProductPayload | null> {
  const decoded = decodeURIComponent(slugOrId).trim();
  const db = await getD1Drizzle();
  if (!db) return null;

  try {
    const rows = await db
      .select()
      .from(productsTable)
      .where(
        or(
          eq(productsTable.slug, decoded.toLowerCase()),
          eq(productsTable.id, decoded),
          eq(productsTable.sku, decoded.toUpperCase()),
        ),
      )
      .limit(1);

    if (rows.length === 0) return null;

    const d1Row = rows[0];
    const pdp = mapD1RowToProductItem(d1Row);
    const category: ProductCategory = PRODUCT_CATEGORIES.includes(
      d1Row.category as ProductCategory,
    )
      ? (d1Row.category as ProductCategory)
      : "Men's Smocks";

    const standardSizes: StandardSize[] = (pdp.detailSizes ?? []).filter(
      (s): s is StandardSize => STANDARD_SIZES.includes(s as StandardSize),
    );

    const visibility: ProductVisibilityMode =
      d1Row.visibility === "Schedule" || d1Row.visibility === "Hidden"
        ? d1Row.visibility
        : "Published";

    return {
      row: {
        uid: d1Row.id,
        productId: d1Row.sku,
        slug: d1Row.slug,
        storefrontId: d1Row.slug,
        name: d1Row.title,
        category,
        price: Number(d1Row.price),
        stock: d1Row.stock,
        sizes: standardSizes.length > 0 ? standardSizes : ["M", "L", "XL"],
        status: d1Row.status === "Non Active" ? "Non Active" : "Active",
        image: d1Row.primaryImageUrl,
        updatedAt: d1Row.updatedAt,
        pdpProduct: pdp,
      },
      pdp,
      visibility,
      publishDate: d1Row.publishDate,
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const d1Match = await loadD1EditPayload(slug);
  const fallbackMatch = d1Match ?? resolveAdminProductForEdit(slug);

  return {
    title: fallbackMatch
      ? `Edit ${fallbackMatch.row.name} | D smocks Admin`
      : "Edit Product | D smocks Admin",
    description:
      "Edit handwoven garment specifications, pricing, URL slug, Cloudflare R2 gallery photography, and storefront comparison details.",
  };
}

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const serverInitialData = await loadD1EditPayload(slug);

  return (
    <AdminEditProductLoader
      slugParam={slug}
      serverInitialData={serverInitialData}
    />
  );
}
