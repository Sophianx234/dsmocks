"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import {
  AdminNewProductView,
  type InitialEditProductPayload,
} from "@/components/admin-new-product-view";
import { AdminShell } from "@/components/admin-shell";
import {
  getCustomAdminProductsServerSnapshot,
  loadCustomAdminProducts,
  resolveAdminProductForEdit,
  subscribeCustomAdminProducts,
} from "@/data/admin-products";

export function AdminEditProductLoader({
  slugParam,
  serverInitialData,
}: {
  slugParam: string;
  serverInitialData: InitialEditProductPayload | null;
}) {
  const customProducts = useSyncExternalStore(
    subscribeCustomAdminProducts,
    loadCustomAdminProducts,
    getCustomAdminProductsServerSnapshot,
  );

  const resolvedData = useMemo<InitialEditProductPayload | null>(() => {
    if (serverInitialData) return serverInitialData;
    // Reference customProducts so useMemo recomputes whenever local edits change
    void customProducts;
    return resolveAdminProductForEdit(slugParam);
  }, [serverInitialData, customProducts, slugParam]);

  if (!resolvedData) {
    return (
      <AdminShell activeSection="Products">
        <div className="flex flex-col items-center justify-center rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-20 text-center">
          <span className="rounded-[2px] bg-primary/10 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.08em] text-primary uppercase">
            Product Not Found
          </span>
          <h2 className="mt-3 font-serif text-2xl tracking-[-0.02em] text-[#141820] sm:text-3xl">
            Could not find product &ldquo;{decodeURIComponent(slugParam)}&rdquo;
          </h2>
          <p className="mt-2 max-w-[46ch] text-[13px] leading-relaxed text-[#5c6574]">
            The requested garment may have been deleted or its URL slug changed.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/admin/products"
              className="inline-flex h-10 items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
            >
              Return to List Product
            </Link>
            <Link
              href="/admin/products/new"
              className="inline-flex h-10 items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface px-5 text-[13px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary"
            >
              Add New Product
            </Link>
          </div>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminNewProductView
      key={`${resolvedData.row.uid}-${resolvedData.row.slug}`}
      mode="edit"
      initialEditData={resolvedData}
    />
  );
}
