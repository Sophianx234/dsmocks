"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { ProductDetailsView } from "@/components/product-details-view";
import {
  getCustomAdminProductsServerSnapshot,
  loadCustomAdminProducts,
  subscribeCustomAdminProducts,
} from "@/data/admin-products";

export function StorefrontPdpClientFallback({
  slugOrId,
}: {
  slugOrId: string;
}) {
  const customRows = useSyncExternalStore(
    subscribeCustomAdminProducts,
    loadCustomAdminProducts,
    getCustomAdminProductsServerSnapshot,
  );

  const matchedProduct = useMemo(() => {
    const normalized = slugOrId.trim().toLowerCase();
    const row = customRows.find(
      (item) =>
        item.slug?.toLowerCase() === normalized ||
        item.uid.toLowerCase() === normalized ||
        item.productId.toLowerCase() === normalized,
    );
    if (!row) return null;
    if (row.pdpProduct) return row.pdpProduct;

    return {
      id: row.uid,
      slug: row.slug,
      sku: row.productId,
      title: row.name,
      image: row.image,
      rating: 5 as const,
      price: `£${row.price.toFixed(2)}`,
      numericPrice: row.price,
      tabs: ["New Arrivals" as const],
      category: row.category,
      sizes: row.sizes,
      colors: ["Indigo" as const],
      description:
        "Hand-loomed on narrow traditional strip looms in Northern Ghana from breathable cotton.",
      stock: row.stock,
      popularity: 95,
      arrivalOrder: 0,
    };
  }, [customRows, slugOrId]);

  if (matchedProduct) {
    return (
      <main className="flex flex-1 flex-col">
        <ProductDetailsView key={matchedProduct.id} product={matchedProduct} />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <span className="rounded-[2px] bg-primary/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">
        404 &bull; Slug Not Found
      </span>
      <h1 className="mt-4 font-serif text-3xl tracking-[-0.02em] text-[#181d25] sm:text-4xl">
        We couldn&rsquo;t locate that handwoven piece.
      </h1>
      <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-[#5c6574]">
        No garment matched <code className="font-mono">/shop/{slugOrId}</code>{" "}
        in Cloudflare D1 or the storefront catalog.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/shop"
          className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
        >
          Browse Shop Catalog
        </Link>
        <Link
          href="/admin/products/new"
          className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#181d25] transition-colors hover:border-primary hover:text-primary"
        >
          Create Product in Admin
        </Link>
      </div>
    </main>
  );
}
