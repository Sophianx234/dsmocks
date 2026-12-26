"use client";

import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/components/language-provider";
import { ProductCard } from "@/components/product-card";
import {
  CATALOG_PRODUCTS,
  type FilterTab,
  type ProductItem,
} from "@/data/products";

const FILTER_TABS: readonly FilterTab[] = [
  "Best Seller",
  "New Arrivals",
  "Most Popular",
];

const SHOWCASE_BASE = CATALOG_PRODUCTS.slice(0, 15);

function getProductsForTab(tab: FilterTab): readonly ProductItem[] {
  if (tab === "Best Seller") return SHOWCASE_BASE;
  if (tab === "New Arrivals") {
    return [
      ...SHOWCASE_BASE.filter((item) => item.tabs.includes("New Arrivals")),
      ...SHOWCASE_BASE.filter((item) => !item.tabs.includes("New Arrivals")),
    ].slice(0, 15);
  }
  return [
    ...SHOWCASE_BASE.filter((item) => item.tabs.includes("Most Popular")),
    ...SHOWCASE_BASE.filter((item) => !item.tabs.includes("Most Popular")),
  ].slice(0, 15);
}

export function ProductShowcase() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<FilterTab>("Best Seller");

  const visibleItems = getProductsForTab(activeTab);
  const tabLabels: Record<FilterTab, string> = {
    "Best Seller": t.showcase.bestSeller,
    "New Arrivals": t.showcase.newArrivals,
    "Most Popular": t.showcase.mostPopular,
  };

  return (
    <section
      aria-label="Featured products"
      className="w-full pt-6 pb-16 sm:pt-10 sm:pb-24"
    >
      {/* Top Centered Filter Tabs */}
      <div
        role="tablist"
        aria-label="Product collections"
        className="flex flex-wrap items-center justify-center gap-7 sm:gap-11"
      >
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab)}
              className={`cursor-pointer text-[17px] tracking-[-0.015em] transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none sm:text-[19px] ${
                isActive
                  ? "font-medium text-[#1b2028]"
                  : "font-normal text-[#b0b7c3] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              }`}
            >
              {tabLabels[tab]}
            </button>
          );
        })}
      </div>

      {/* 5x3 Product Grid */}
      <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:mt-12 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-11 md:grid-cols-4 lg:grid-cols-5 lg:gap-x-6 lg:gap-y-12">
        {visibleItems.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {/* Bottom Centered "DISCOVER MORE" Link to /shop */}
      <div className="mt-14 flex justify-center sm:mt-16">
        <Link
          href="/shop"
          className="border-b-[1.5px] border-[#1f242d] pb-1 text-[11px] font-bold tracking-[0.14em] text-[#1f242d] uppercase transition-[color,border-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:border-primary focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
        >
          {t.showcase.discoverMore}
        </Link>
      </div>
    </section>
  );
}
