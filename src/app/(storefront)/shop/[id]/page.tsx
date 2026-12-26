import { eq, or } from "drizzle-orm";
import type { Metadata } from "next";
import { ProductDetailsView } from "@/components/product-details-view";
import { StorefrontPdpClientFallback } from "@/components/storefront-pdp-client-fallback";
import {
  CATALOG_PRODUCTS,
  getProductHrefSlug,
  type ProductItem,
} from "@/data/products";
import { getD1Drizzle } from "@/db";
import { productsTable } from "@/db/schema";
import { mapD1RowToProductItem } from "@/lib/product-mapper";

export function generateStaticParams() {
  const params: { id: string }[] = [];
  for (const product of CATALOG_PRODUCTS) {
    params.push({ id: getProductHrefSlug(product) });
    params.push({ id: product.id });
  }
  return params;
}

async function resolveStorefrontProduct(
  slugOrId: string,
): Promise<ProductItem | null> {
  const normalized = decodeURIComponent(slugOrId).trim();

  // 1. Check Cloudflare D1 `products` table by unique `slug` or `id`
  const db = await getD1Drizzle();
  if (db) {
    try {
      const rows = await db
        .select()
        .from(productsTable)
        .where(
          or(
            eq(productsTable.slug, normalized.toLowerCase()),
            eq(productsTable.id, normalized),
          ),
        )
        .limit(1);

      if (rows.length > 0) {
        return mapD1RowToProductItem(rows[0]);
      }
    } catch {
      // Fall back to static catalog if D1 query fails
    }
  }

  // 2. Match static storefront catalog by generated slug or legacy id
  const lower = normalized.toLowerCase();
  const staticMatch = CATALOG_PRODUCTS.find(
    (item) =>
      getProductHrefSlug(item).toLowerCase() === lower ||
      item.id.toLowerCase() === lower,
  );

  return staticMatch ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await resolveStorefrontProduct(id);

  if (!product) {
    return {
      title: "Handwoven Garment | D smocks",
    };
  }

  return {
    title: `${product.title} | D smocks`,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await resolveStorefrontProduct(id);

  if (!product) {
    return <StorefrontPdpClientFallback slugOrId={id} />;
  }

  return (
    <main className="flex flex-1 flex-col">
      <ProductDetailsView key={product.id} product={product} />
    </main>
  );
}
