"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  MdArrowForward,
  MdCheck,
  MdClose,
  MdSearch,
  MdShoppingCart,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { addItemToCart } from "@/data/cart-store";
import {
  getProductHrefSlug,
  type ProductItem,
} from "@/data/products";

const SEARCH_DEBOUNCE_MS = 280;

interface NavbarSearchProps {
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
}

export function NavbarSearch({ variant, onNavigate }: NavbarSearchProps) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ProductItem[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [settledQuery, setSettledQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  const trimmedQuery = query.trim();
  const isLoading = Boolean(trimmedQuery) && settledQuery !== trimmedQuery;
  const hasSearched = Boolean(trimmedQuery) && settledQuery === trimmedQuery;

  // Debounced search against /api/products/search
  useEffect(() => {
    if (!trimmedQuery) {
      return;
    }

    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/products/search?q=${encodeURIComponent(trimmedQuery)}&limit=6`,
          { signal: controller.signal },
        );
        if (!res.ok) {
          throw new Error("Search failed");
        }
        const payload = (await res.json()) as {
          products?: ProductItem[];
          total?: number;
        };
        if (controller.signal.aborted) return;
        setResults(Array.isArray(payload.products) ? payload.products : []);
        setTotalMatches(
          typeof payload.total === "number"
            ? payload.total
            : Array.isArray(payload.products)
              ? payload.products.length
              : 0,
        );
        setSettledQuery(trimmedQuery);
        setActiveIndex(-1);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setResults([]);
        setTotalMatches(0);
        setSettledQuery(trimmedQuery);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setTotalMatches(0);
    setSettledQuery("");
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  const handleNavigateToProduct = (product: ProductItem) => {
    const slug = getProductHrefSlug(product);
    handleClose();
    onNavigate?.();
    router.push(`/shop/${slug}`);
  };

  const handleAddToCart = (
    event: React.MouseEvent<HTMLButtonElement>,
    product: ProductItem,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    addItemToCart({
      product,
      size: product.sizes[0] || "L",
      color: product.colors[0] || "Indigo",
      quantity: 1,
    });
    const key = getProductHrefSlug(product);
    setAddedIds((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setAddedIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 1500);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      handleClose();
      return;
    }

    if (event.key === "ArrowDown") {
      if (!isOpen || results.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
      return;
    }

    if (event.key === "ArrowUp") {
      if (!isOpen || results.length === 0) return;
      event.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? results.length - 1 : prev - 1,
      );
      return;
    }

    if (event.key === "Enter") {
      if (activeIndex >= 0 && results[activeIndex]) {
        event.preventDefault();
        handleNavigateToProduct(results[activeIndex]);
      } else if (results.length === 1) {
        event.preventDefault();
        handleNavigateToProduct(results[0]);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!trimmedQuery) return;
    if (activeIndex >= 0 && results[activeIndex]) {
      handleNavigateToProduct(results[activeIndex]);
      return;
    }
    handleClose();
    onNavigate?.();
    router.push("/shop");
  };

  const showDropdown = isOpen && trimmedQuery.length > 0;

  return (
    <div
      ref={containerRef}
      className={
        variant === "desktop"
          ? "relative hidden sm:block"
          : "relative sm:hidden"
      }
    >
      <form
        role="search"
        onSubmit={handleSubmit}
        className={
          variant === "desktop"
            ? "group flex h-12 w-56 items-center gap-3 rounded-full bg-surface px-5 shadow-[0_2px_6px_rgba(38,51,77,0.02)] ring-1 ring-transparent transition-all focus-within:shadow-[0_4px_16px_rgba(6,86,190,0.08)] focus-within:ring-primary/25 md:w-64 lg:w-[300px] xl:w-[330px]"
            : "group flex h-11 items-center gap-3 rounded-full bg-background px-4 ring-1 ring-transparent transition-all focus-within:bg-surface focus-within:ring-primary/30"
        }
      >
        <MdSearch
          className={
            variant === "desktop"
              ? "size-[20px] shrink-0 text-[#c7cdd8] transition-colors group-focus-within:text-primary"
              : "size-[19px] shrink-0 text-icon-muted group-focus-within:text-primary"
          }
        />
        <input
          ref={inputRef}
          type="text"
          value={query}
          role="combobox"
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            const nextVal = e.target.value;
            setQuery(nextVal);
            setIsOpen(true);
            if (!nextVal.trim()) {
              setResults([]);
              setTotalMatches(0);
              setSettledQuery("");
              setActiveIndex(-1);
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={t.search.placeholder}
          aria-label="Search products"
          aria-expanded={showDropdown}
          aria-controls={`navbar-search-results-${variant}`}
          aria-autocomplete="list"
          autoComplete="off"
          className="w-full bg-transparent text-[13px] font-medium text-foreground placeholder:text-[#86909e] focus:outline-none"
        />

        {isLoading && (
          <span
            aria-label="Searching"
            className="size-4 shrink-0 animate-spin rounded-full border-2 border-primary/25 border-t-primary"
          />
        )}

        {!isLoading && query.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-icon-muted transition-colors hover:text-primary"
          >
            <MdClose className="size-4" />
          </button>
        )}
      </form>

      {/* Debounced Search Results Dropdown */}
      {showDropdown && (
        <div
          id={`navbar-search-results-${variant}`}
          role="listbox"
          aria-label="Search results"
          className={
            variant === "desktop"
              ? "absolute top-full left-1/2 z-50 mt-2.5 w-[390px] max-w-[92vw] -translate-x-1/2 overflow-hidden rounded-[4px] border border-[#e3e7ef] bg-surface shadow-[0_18px_42px_-12px_rgba(15,23,42,0.2)] lg:w-[440px]"
              : "absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[4px] border border-[#e3e7ef] bg-surface shadow-[0_18px_42px_-12px_rgba(15,23,42,0.2)]"
          }
        >
          {/* Dropdown Header */}
          <div className="flex items-center justify-between border-b border-[#eff2f6] bg-background/60 px-3.5 py-2 text-[11px]">
            <span className="font-mono font-semibold tracking-[0.06em] text-[#5c6574] uppercase">
              {isLoading
                ? t.search.searching
                : `${totalMatches} ${totalMatches === 1 ? t.search.result : t.search.results}`}
            </span>
            <span className="truncate pl-3 font-mono text-[#8c95a4]">
              &ldquo;{trimmedQuery}&rdquo;
            </span>
          </div>

          {/* Results List */}
          {isLoading && results.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono text-[12px] text-muted-foreground">
              {t.search.lookingUp}
            </div>
          ) : results.length > 0 ? (
            <ul className="max-h-[360px] divide-y divide-[#f2f4f8] overflow-y-auto">
              {results.map((product, index) => {
                const slug = getProductHrefSlug(product);
                const isAdded = Boolean(addedIds[slug]);
                const isActive = index === activeIndex;

                return (
                  <li
                    key={slug}
                    role="option"
                    aria-selected={isActive}
                    className={`flex items-center gap-3 px-3.5 py-3 transition-colors ${
                      isActive ? "bg-[#eef4fc]" : "hover:bg-[#f7f9fc]"
                    }`}
                  >
                    <Link
                      href={`/shop/${slug}`}
                      onClick={() => {
                        handleClose();
                        onNavigate?.();
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-[3px] bg-[#f3f5f8]">
                        <Image
                          src={product.image}
                          alt={product.title}
                          width={112}
                          height={112}
                          sizes="56px"
                          className="h-full w-full object-cover object-center"
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13.5px] font-semibold text-[#141820]">
                            {product.title}
                          </span>
                          {product.badge && (
                            <span
                              className={`shrink-0 rounded-[2px] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                                product.badge === "Sale"
                                  ? "bg-[#fee2e2] text-[#c83232]"
                                  : "bg-primary/10 text-primary"
                              }`}
                            >
                              {product.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#7c8594]">
                          {product.category}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="font-mono text-[12.5px] font-bold text-[#141820] tabular-nums">
                            {formatPrice(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="font-mono text-[11px] text-[#8c95a4] line-through tabular-nums">
                              {formatPrice(product.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(e, product)}
                      aria-label={`Add ${product.title} to cart`}
                      className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[3px] px-2.5 text-[11.5px] font-semibold transition-all duration-150 active:scale-[0.96] ${
                        isAdded
                          ? "bg-[#15803d] text-white"
                          : "bg-primary text-primary-foreground hover:bg-[#054aa3]"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <MdCheck className="size-3.5" />
                          <span className={variant === "mobile" ? "sr-only" : ""}>
                            {t.search.added}
                          </span>
                        </>
                      ) : (
                        <>
                          <MdShoppingCart className="size-3.5" />
                          <span className={variant === "mobile" ? "sr-only" : ""}>
                            {t.search.add}
                          </span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : hasSearched ? (
            <div className="px-4 py-8 text-center">
              <p className="text-[13.5px] font-semibold text-[#141820]">
                {t.search.noProducts}
              </p>
              <p className="mt-1 text-[12px] text-[#7c8594]">
                {t.search.trySearching}
              </p>
            </div>
          ) : null}

          {/* Footer Link */}
          <div className="border-t border-[#eff2f6] bg-background/40 px-3.5 py-2.5">
            <Link
              href="/shop"
              onClick={() => {
                handleClose();
                onNavigate?.();
              }}
              className="flex items-center justify-between text-[12px] font-semibold text-primary transition-opacity hover:opacity-80"
            >
              <span>{t.search.browseAll}</span>
              <MdArrowForward className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
