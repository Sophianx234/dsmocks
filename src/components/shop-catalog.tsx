"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MdArrowBack,
  MdArrowDropDown,
  MdArrowForward,
  MdCheck,
  MdClose,
  MdFormatListBulleted,
  MdGridOn,
  MdTune,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { ProductCard } from "@/components/product-card";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_COLORS,
  STANDARD_SIZES,
  type ProductCategory,
  type ProductColorName,
  type ProductItem,
  type StandardSize,
} from "@/data/products";
import { mapD1RowToProductItem, type D1ProductRow } from "@/lib/product-mapper";

type SortOption =
  | "default"
  | "popularity"
  | "rating"
  | "latest"
  | "price-asc"
  | "price-desc";

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: "default", label: "Default sorting" },
  { value: "popularity", label: "Sort by popularity" },
  { value: "rating", label: "Sort by average rating" },
  { value: "latest", label: "Sort by latest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

const ITEMS_PER_PAGE = 12;

interface ShopCatalogProps {
  initialCategory?: ProductCategory | null;
}

export function ShopCatalog({ initialCategory = null }: ShopCatalogProps) {
  const { t } = useLanguage();
  const { formatAmount, formatPrice } = useCurrency();
  const [liveProducts, setLiveProducts] = useState<ProductItem[]>([]);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory | null>(initialCategory);
  const [selectedSizes, setSelectedSizes] = useState<StandardSize[]>([]);
  const [selectedColors, setSelectedColors] = useState<ProductColorName[]>([]);
  const [draftPriceState, setDraftPrice] = useState<[number, number] | null>(
    null,
  );
  const [appliedPriceState, setAppliedPrice] = useState<
    [number, number] | null
  >(null);
  const [currentPage, setCurrentPage] = useState(1);

  const sortDropdownRef = useRef<HTMLDivElement>(null);
  const catalogTopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/products", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { products?: D1ProductRow[] } | null) => {
        if (cancelled) return;
        const activeRows = Array.isArray(payload?.products)
          ? payload.products.filter(
              (r) => r.status !== "Non Active" && r.visibility !== "Hidden",
            )
          : [];
        setLiveProducts(activeRows.map(mapD1RowToProductItem));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const priceBounds = useMemo<[number, number]>(() => {
    if (liveProducts.length === 0) return [0, 200];
    const prices = liveProducts.map((p) => p.numericPrice);
    const min = Math.floor(Math.min(...prices));
    const max = Math.ceil(Math.max(...prices));
    return [min, max > min ? max : min + 1];
  }, [liveProducts]);

  const MIN_CATALOG_PRICE = priceBounds[0];
  const MAX_CATALOG_PRICE = priceBounds[1];
  const draftPrice = draftPriceState ?? priceBounds;
  const appliedPrice = appliedPriceState ?? priceBounds;

  useEffect(() => {
    if (!isSortOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setIsSortOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSortOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSortOpen]);

  useEffect(() => {
    if (!isMobileFilterOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMobileFilterOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileFilterOpen]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<ProductCategory, number>();
    for (const product of liveProducts) {
      counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
    }
    return counts;
  }, [liveProducts]);

  const availableCategories = useMemo(
    () =>
      PRODUCT_CATEGORIES.filter((cat) => (categoryCounts.get(cat) ?? 0) > 0),
    [categoryCounts],
  );

  const availableSizes = useMemo(
    () =>
      STANDARD_SIZES.filter((size) =>
        liveProducts.some((p) => p.sizes.includes(size)),
      ),
    [liveProducts],
  );

  const colorCounts = useMemo(() => {
    const counts = new Map<ProductColorName, number>();
    for (const product of liveProducts) {
      for (const c of product.colors) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
    }
    return counts;
  }, [liveProducts]);

  const availableColors = useMemo(
    () => PRODUCT_COLORS.filter((col) => (colorCounts.get(col.name) ?? 0) > 0),
    [colorCounts],
  );

  const topRatedProducts = useMemo(
    () =>
      [...liveProducts]
        .sort((a, b) => b.rating - a.rating || b.popularity - a.popularity)
        .slice(0, 4),
    [liveProducts],
  );

  const filteredAndSortedProducts = useMemo(() => {
    const filtered = liveProducts.filter((product) => {
      if (selectedCategory && product.category !== selectedCategory) {
        return false;
      }
      if (
        selectedSizes.length > 0 &&
        !selectedSizes.some((size) => product.sizes.includes(size))
      ) {
        return false;
      }
      if (
        selectedColors.length > 0 &&
        !selectedColors.some((color) => product.colors.includes(color))
      ) {
        return false;
      }
      if (
        product.numericPrice < appliedPrice[0] ||
        product.numericPrice > appliedPrice[1]
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "default") return filtered;

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "popularity":
          return b.popularity - a.popularity;
        case "rating":
          return b.rating - a.rating || b.popularity - a.popularity;
        case "latest":
          return a.arrivalOrder - b.arrivalOrder;
        case "price-asc":
          return a.numericPrice - b.numericPrice;
        case "price-desc":
          return b.numericPrice - a.numericPrice;
        default:
          return 0;
      }
    });
  }, [
    liveProducts,
    selectedCategory,
    selectedSizes,
    selectedColors,
    appliedPrice,
    sortBy,
  ]);

  const totalResults = filteredAndSortedProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalResults / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalResults);
  const paginatedProducts = filteredAndSortedProducts.slice(
    startIndex,
    endIndex,
  );

  const isPriceFiltered =
    appliedPrice[0] > MIN_CATALOG_PRICE || appliedPrice[1] < MAX_CATALOG_PRICE;

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    (isPriceFiltered ? 1 : 0);

  const toggleSize = (size: StandardSize) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
    setCurrentPage(1);
  };

  const toggleColor = (color: ProductColorName) => {
    setSelectedColors((prev) =>
      prev.includes(color)
        ? prev.filter((c) => c !== color)
        : [...prev, color],
    );
    setCurrentPage(1);
  };

  const handleCategorySelect = (category: ProductCategory | null) => {
    setSelectedCategory((prev) => (prev === category ? null : category));
    setCurrentPage(1);
  };

  const handleApplyPrice = () => {
    setAppliedPrice(draftPrice);
    setCurrentPage(1);
  };

  const resetAllFilters = () => {
    setSelectedCategory(null);
    setSelectedSizes([]);
    setSelectedColors([]);
    setDraftPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
    setAppliedPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
    setCurrentPage(1);
  };

  const goToPage = (page: number) => {
    setCurrentPage(page);
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    catalogTopRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  };

  const minPercent =
    ((draftPrice[0] - MIN_CATALOG_PRICE) /
      Math.max(1, MAX_CATALOG_PRICE - MIN_CATALOG_PRICE)) *
    100;
  const maxPercent =
    ((draftPrice[1] - MIN_CATALOG_PRICE) /
      Math.max(1, MAX_CATALOG_PRICE - MIN_CATALOG_PRICE)) *
    100;

  const currentSortLabel =
    SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label ??
    "Default sorting";

  const sidebarContent = (
    <div className="flex flex-col gap-6">
      {/* 1. Categories Panel */}
      <div className="rounded-[4px] border border-[#e7ebf1] bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1b2028]">
            Categories
          </h2>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => handleCategorySelect(null)}
              className="cursor-pointer font-mono text-[11px] font-medium text-primary transition-opacity duration-150 hover:opacity-80"
            >
              Reset
            </button>
          )}
        </div>

        <ul className="mt-3 divide-y divide-[#eff2f6]">
          <li>
            <button
              type="button"
              onClick={() => handleCategorySelect(null)}
              className={`flex w-full cursor-pointer items-center justify-between py-2.5 text-left text-[13px] transition-colors duration-150 ease-[var(--ease-out)] ${
                selectedCategory === null
                  ? "font-semibold text-primary"
                  : "text-[#4a5260] [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
              }`}
            >
              <span>All Collections</span>
              <span className="font-mono text-[11.5px] text-[#9ba3b0]">
                ({liveProducts.length})
              </span>
            </button>
          </li>

          {availableCategories.map((category) => {
            const isSelected = selectedCategory === category;
            const count = categoryCounts.get(category) ?? 0;
            return (
              <li key={category}>
                <button
                  type="button"
                  onClick={() => handleCategorySelect(category)}
                  className={`flex w-full cursor-pointer items-center justify-between py-2.5 text-left text-[13px] transition-colors duration-150 ease-[var(--ease-out)] ${
                    isSelected
                      ? "font-semibold text-primary"
                      : "text-[#4a5260] [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`font-mono text-[11.5px] ${
                      isSelected ? "text-primary" : "text-[#9ba3b0]"
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 2. Standard Sizes Filter Panel ("S, M, L, XL, XXL") */}
      <div className="rounded-[4px] border border-[#e7ebf1] bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1b2028]">
            Filter By Size
          </h2>
          {selectedSizes.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedSizes([]);
                setCurrentPage(1);
              }}
              className="cursor-pointer font-mono text-[11px] font-medium text-primary transition-opacity duration-150 hover:opacity-80"
            >
              Clear
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="Filter by standard clothing size"
          className="mt-4 grid grid-cols-5 gap-2"
        >
          {availableSizes.map((size) => {
            const isSelected = selectedSizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleSize(size)}
                className={`inline-flex h-9 cursor-pointer items-center justify-center rounded-[3px] font-mono text-[12px] font-medium transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] active:scale-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-xs ring-1 ring-primary"
                    : "bg-background text-[#2b313b] ring-1 ring-[#dfe4ed] [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary [@media(hover:hover)_and_(pointer:fine)]:hover:ring-primary"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Color Filter Panel */}
      <div className="rounded-[4px] border border-[#e7ebf1] bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1b2028]">
            Color
          </h2>
          {selectedColors.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedColors([]);
                setCurrentPage(1);
              }}
              className="cursor-pointer font-mono text-[11px] font-medium text-primary transition-opacity duration-150 hover:opacity-80"
            >
              Clear
            </button>
          )}
        </div>

        <ul className="mt-4 flex flex-col gap-2.5">
          {availableColors.map((color) => {
            const isChecked = selectedColors.includes(color.name);
            const count = colorCounts.get(color.name) ?? 0;
            return (
              <li key={color.name}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleColor(color.name)}
                  className="group flex w-full cursor-pointer items-center justify-between py-0.5 text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex size-3.5 shrink-0 items-center justify-center rounded-[2px] border transition-colors duration-150 ${
                        isChecked
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-[#cfd6e2] bg-background [@media(hover:hover)_and_(pointer:fine)]:group-hover:border-primary"
                      }`}
                    >
                      {isChecked && <MdCheck className="size-2.5" />}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: color.hex }}
                      className="size-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                    />
                    <span
                      className={`text-[13px] underline-offset-3 transition-colors duration-150 ${
                        isChecked
                          ? "font-medium text-primary underline"
                          : "text-[#4a5260] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary [@media(hover:hover)_and_(pointer:fine)]:group-hover:underline"
                      }`}
                    >
                      {color.name}
                    </span>
                  </span>

                  <span className="font-mono text-[11.5px] text-[#7a8392]">
                    ({count})
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* 4. Filter By Price Panel */}
      <div className="rounded-[4px] border border-[#e7ebf1] bg-surface p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1b2028]">
            Filter By Price
          </h2>
          {isPriceFiltered && (
            <button
              type="button"
              onClick={() => {
                setDraftPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
                setAppliedPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
                setCurrentPage(1);
              }}
              className="cursor-pointer font-mono text-[11px] font-medium text-primary transition-opacity duration-150 hover:opacity-80"
            >
              Reset
            </button>
          )}
        </div>

        {/* Dual Range Track */}
        <div className="relative mt-6 h-5 w-full">
          <div className="absolute top-1/2 right-0 left-0 h-[3.5px] -translate-y-1/2 rounded-full bg-[#e3e7ef]" />
          <div
            style={{
              left: `${minPercent}%`,
              right: `${100 - maxPercent}%`,
            }}
            className="absolute top-1/2 h-[3.5px] -translate-y-1/2 rounded-full bg-primary"
          />

          <input
            type="range"
            min={MIN_CATALOG_PRICE}
            max={MAX_CATALOG_PRICE}
            step={5}
            value={draftPrice[0]}
            aria-label="Minimum price"
            onChange={(e) => {
              const nextMin = Math.min(
                Number(e.target.value),
                draftPrice[1] - 10,
              );
              setDraftPrice([nextMin, draftPrice[1]]);
            }}
            className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:shadow-sm [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-sm"
          />

          <input
            type="range"
            min={MIN_CATALOG_PRICE}
            max={MAX_CATALOG_PRICE}
            step={5}
            value={draftPrice[1]}
            aria-label="Maximum price"
            onChange={(e) => {
              const nextMax = Math.max(
                Number(e.target.value),
                draftPrice[0] + 10,
              );
              setDraftPrice([draftPrice[0], nextMax]);
            }}
            className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:shadow-sm [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-sm"
          />
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-muted-foreground">
            {t.shop.price}:{" "}
            <span className="ml-1 font-mono font-medium text-[#1b2028] tabular-nums">
              {formatAmount(draftPrice[0])} &ndash; {formatAmount(draftPrice[1])}
            </span>
          </p>

          <button
            type="button"
            onClick={handleApplyPrice}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[3px] border border-[#dce1ea] bg-surface px-4 text-[12.5px] font-semibold text-[#1b2028] transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
          >
            Filter
          </button>
        </div>
      </div>

      {/* 5. Top Rated Products Panel */}
      <div className="rounded-[4px] border border-[#e7ebf1] bg-surface p-6">
        <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#1b2028]">
          Top Rated Products
        </h2>

        <ul className="mt-5 flex flex-col gap-4">
          {topRatedProducts.map((item) => (
            <li key={item.id}>
              <Link
                href={`/shop/${item.id}`}
                onClick={() => setIsMobileFilterOpen(false)}
                className="group flex w-full items-center gap-3.5 text-left"
              >
                <span className="relative size-14 shrink-0 overflow-hidden bg-[#eeeeef]">
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={120}
                    height={120}
                    sizes="56px"
                    className="h-full w-full object-cover object-center transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-105"
                  />
                </span>

                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 text-[12.5px] leading-snug font-medium text-[#2b313b] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
                    {item.title}
                  </span>
                  <span className="mt-1 font-mono text-[13px] font-semibold text-primary">
                    {formatPrice(item.price)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div
      ref={catalogTopRef}
      className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 pt-3 pb-20 sm:px-10 sm:pt-5 sm:pb-24 lg:flex-row lg:items-start lg:gap-8 lg:px-16 xl:gap-10"
    >
      {/* Left Main Column: Top Bar + Product Grid/List + Pagination */}
      <div className="min-w-0 flex-1">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6">
          {/* View Mode Switcher + Mobile Filter Trigger */}
          <div className="flex items-center gap-4">
            <div
              role="group"
              aria-label="Product layout view"
              className="flex items-center gap-3.5"
            >
              <button
                type="button"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={`inline-flex cursor-pointer items-center gap-1.5 text-[13px] transition-colors duration-150 ease-[var(--ease-out)] ${
                  viewMode === "grid"
                    ? "font-semibold text-primary"
                    : "font-normal text-[#5c6472] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                }`}
              >
                <MdGridOn className="size-4" />
                <span>Grid</span>
              </button>

              <button
                type="button"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                className={`inline-flex cursor-pointer items-center gap-1.5 text-[13px] transition-colors duration-150 ease-[var(--ease-out)] ${
                  viewMode === "list"
                    ? "font-semibold text-primary"
                    : "font-normal text-[#5c6472] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                }`}
              >
                <MdFormatListBulleted className="size-4" />
                <span>List</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 text-[12.5px] font-medium text-foreground ring-1 ring-[#dfe4ed] transition-[transform,color,box-shadow] duration-150 ease-[var(--ease-out)] active:scale-95 lg:hidden"
            >
              <MdTune className="size-4 text-primary" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex size-4 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-semibold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Center: Sort By Dropdown */}
          <div className="flex items-center gap-2.5" ref={sortDropdownRef}>
            <span className="text-[13px] font-medium text-[#2b313b]">
              Sort By :
            </span>

            <div className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isSortOpen}
                onClick={() => setIsSortOpen((prev) => !prev)}
                className="inline-flex min-w-[156px] cursor-pointer items-center justify-between gap-3 border-b border-[#dfe4ec] pb-1 text-[13px] text-[#5c6472] transition-colors duration-150 ease-[var(--ease-out)] focus-visible:border-primary focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/50 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
              >
                <span>{currentSortLabel}</span>
                <MdArrowDropDown
                  className={`size-4 text-[#8d95a3] transition-transform duration-150 ${
                    isSortOpen ? "rotate-180 text-primary" : ""
                  }`}
                />
              </button>

              {isSortOpen && (
                <ul
                  role="listbox"
                  aria-label="Sort products"
                  className="absolute top-full left-0 z-30 mt-1.5 min-w-[190px] origin-top rounded-xl bg-surface p-1.5 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.06]"
                >
                  {SORT_OPTIONS.map((option) => {
                    const isSelected = option.value === sortBy;
                    return (
                      <li key={option.value}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setSortBy(option.value);
                            setIsSortOpen(false);
                            setCurrentPage(1);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors duration-150 ${
                            isSelected
                              ? "bg-primary/8 font-medium text-primary"
                              : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background"
                          }`}
                        >
                          {option.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Right: Showing X–Y of Z results */}
          <p className="text-[13px] text-[#3d4750] tabular-nums">
            {totalResults === 0
              ? "Showing 0 results"
              : `Showing ${startIndex + 1}–${endIndex} of ${totalResults} ${
                  totalResults === 1 ? "result" : "results"
                }`}
          </p>
        </div>

        {/* Active Filter Chips Bar */}
        {activeFilterCount > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            {selectedCategory && (
              <button
                type="button"
                onClick={() => handleCategorySelect(null)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 text-[12px] font-medium text-foreground ring-1 ring-[#dfe4ed] transition-colors duration-150 hover:text-primary"
              >
                <span>{selectedCategory}</span>
                <MdClose className="size-3.5 text-muted-foreground" />
              </button>
            )}

            {selectedSizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => toggleSize(size)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 font-mono text-[11.5px] font-medium text-foreground ring-1 ring-[#dfe4ed] transition-colors duration-150 hover:text-primary"
              >
                <span>Size: {size}</span>
                <MdClose className="size-3.5 text-muted-foreground" />
              </button>
            ))}

            {selectedColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => toggleColor(color)}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 text-[12px] font-medium text-foreground ring-1 ring-[#dfe4ed] transition-colors duration-150 hover:text-primary"
              >
                <span>{color}</span>
                <MdClose className="size-3.5 text-muted-foreground" />
              </button>
            ))}

            {isPriceFiltered && (
              <button
                type="button"
                onClick={() => {
                  setDraftPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
                  setAppliedPrice([MIN_CATALOG_PRICE, MAX_CATALOG_PRICE]);
                  setCurrentPage(1);
                }}
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 font-mono text-[11.5px] font-medium text-foreground ring-1 ring-[#dfe4ed] transition-colors duration-150 hover:text-primary"
              >
                <span>
                  {formatAmount(appliedPrice[0])} &ndash; {formatAmount(appliedPrice[1])}
                </span>
                <MdClose className="size-3.5 text-muted-foreground" />
              </button>
            )}

            <button
              type="button"
              onClick={resetAllFilters}
              className="ml-1 cursor-pointer text-[12px] font-semibold text-primary transition-opacity duration-150 hover:opacity-80"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Product Grid or List */}
        {paginatedProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[4px] border border-[#e7ebf1] bg-surface px-6 py-20 text-center">
            <h2 className="font-serif text-3xl tracking-[-0.015em] text-[#1b2028]">
              No pieces match your selected filters.
            </h2>
            <p className="mt-2 max-w-md text-[13.5px] text-muted-foreground">
              Try clearing one of your size, color, or price filters to view
              more handwoven pieces.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-6 inline-flex h-10 cursor-pointer items-center rounded-full bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              Reset all filters
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:gap-x-6 lg:gap-y-11">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="grid"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {paginatedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                variant="list"
              />
            ))}
          </div>
        )}

        {/* Bottom-Left Circular Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Shop pagination"
            className="mt-12 flex items-center gap-2"
          >
            {safePage > 1 && (
              <button
                type="button"
                onClick={() => goToPage(safePage - 1)}
                aria-label="Previous page"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#eaedf3] text-[#2b313b] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
              >
                <MdArrowBack className="size-4" />
              </button>
            )}

            {Array.from({ length: totalPages }, (_, idx) => {
              const pageNumber = idx + 1;
              const isCurrent = pageNumber === safePage;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => goToPage(pageNumber)}
                  className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full font-mono text-[12.5px] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 ${
                    isCurrent
                      ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                      : "bg-[#eaedf3] font-medium text-[#2b313b] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#dde2ec]"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}

            {safePage < totalPages && (
              <button
                type="button"
                onClick={() => goToPage(safePage + 1)}
                aria-label="Next page"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#eaedf3] text-[#2b313b] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
              >
                <MdArrowForward className="size-4" />
              </button>
            )}
          </nav>
        )}
      </div>

      {/* Right Desktop Sidebar */}
      <aside
        aria-label="Shop filters and top rated products"
        className="mt-12 hidden w-full shrink-0 lg:mt-0 lg:block lg:w-[295px] xl:w-[310px]"
      >
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Slide-over Filter Drawer */}
      {isMobileFilterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Shop filters"
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
        >
          <div
            onClick={() => setIsMobileFilterOpen(false)}
            className="fixed inset-0 bg-[#1e293b]/25 backdrop-blur-[2px]"
          />

          <div className="relative z-10 flex h-full w-full max-w-sm flex-col bg-background shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#e7ebf1] bg-surface px-6 py-4">
              <span className="text-[15px] font-semibold text-[#1b2028]">
                Filters &amp; Categories
              </span>
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                aria-label="Close filters"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <MdClose className="size-4.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">{sidebarContent}</div>

            <div className="border-t border-[#e7ebf1] bg-surface p-4">
              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(false)}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98]"
              >
                Show {totalResults} {totalResults === 1 ? "Result" : "Results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
