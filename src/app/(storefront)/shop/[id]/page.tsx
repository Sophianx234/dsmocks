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
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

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
      title: "Handwoven Garment",
      description:
        "Explore authentic handwoven Ghanaian smocks and contemporary apparel from D smocks.",
    };
  }

  const slug = getProductHrefSlug(product);
  const canonicalPath = `/shop/${encodeURIComponent(slug)}`;
  const ogImage = product.image.startsWith("http")
    ? product.image
    : absoluteUrl(product.image);

  return {
    title: product.title,
    description: product.description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: "website",
      url: absoluteUrl(canonicalPath),
      title: `${product.title} | ${SITE_NAME}`,
      description: product.description,
      siteName: SITE_NAME,
      images: [
        {
          url: ogImage,
          alt: product.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | ${SITE_NAME}`,
      description: product.description,
      images: [ogImage],
    },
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

  const slug = getProductHrefSlug(product);
  const productUrl = absoluteUrl(`/shop/${encodeURIComponent(slug)}`);
  const imageUrl = product.image.startsWith("http")
    ? product.image
    : absoluteUrl(product.image);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: [imageUrl],
    sku: product.sku || product.id,
    category: product.category,
    brand: {
      "@type": "Brand",
      name: SITE_NAME,
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "GHS",
      price: Number(product.numericPrice || 0).toFixed(2),
      availability:
        typeof product.stock === "number" && product.stock <= 0
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
    ...(product.reviewCount && product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.reviewScore ?? product.rating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };

  return (
    <main className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetailsView key={product.id} product={product} />
    </main>
  );
}
