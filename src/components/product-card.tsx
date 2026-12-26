"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  MdCheck,
  MdFavorite,
  MdFavoriteBorder,
  MdShoppingBag,
  MdStar,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import {
  addItemToCart,
  getCartServerSnapshot,
  isProductWishlisted,
  loadCartItems,
  subscribeCartStore,
  toggleProductWishlist,
} from "@/data/cart-store";
import { getProductHrefSlug, type ProductItem } from "@/data/products";

interface ProductCardProps {
  product: ProductItem;
  variant?: "grid" | "list";
}

export function ProductCard({ product, variant = "grid" }: ProductCardProps) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();
  const [activeSwatch, setActiveSwatch] = useState(0);
  const [isAdded, setIsAdded] = useState(false);
  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const isWishlisted = useMemo(
    () => isProductWishlisted(cartItems, product),
    [cartItems, product],
  );
  const productSlugHref = `/shop/${getProductHrefSlug(product)}`;

  const handleToggleWishlist = () => {
    const chosenColor = product.swatches?.[activeSwatch]?.name;
    toggleProductWishlist({
      product,
      color: chosenColor,
      size: product.sizes[0],
    });
  };

  const handleQuickAdd = () => {
    const chosenColor = product.swatches?.[activeSwatch]?.name;
    addItemToCart({
      product,
      color: chosenColor,
      size: product.sizes[0],
      quantity: 1,
    });
    setIsAdded(true);
    window.setTimeout(() => {
      setIsAdded(false);
    }, 1400);
  };

  if (variant === "list") {
    return (
      <article className="group flex flex-col gap-5 rounded-[4px] border border-[#eceff4] bg-surface p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        {/* Square Studio Image Tile */}
        <Link
          href={productSlugHref}
          className="relative aspect-square w-full shrink-0 overflow-hidden bg-[#eeeeef] sm:w-44 md:w-48"
        >
          <Image
            src={product.image}
            alt={product.title}
            width={500}
            height={500}
            sizes="(max-width: 640px) 90vw, 200px"
            unoptimized={
              product.image.startsWith("blob:") ||
              product.image.startsWith("/api/media/")
            }
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
          />

          {product.badge && (
            <span
              className={`absolute top-3 left-3 z-10 inline-flex items-center rounded-[2px] px-2.5 py-[3px] text-[10.5px] leading-none font-semibold tracking-[0.01em] text-white ${
                product.badge === "Hot" ? "bg-[#e81b60]" : "bg-[#f68c74]"
              }`}
            >
              {product.badge === "Hot" ? t.product.hot : t.product.sale}
            </span>
          )}
        </Link>

        {/* List Metadata + Actions */}
        <div className="flex flex-1 flex-col items-start text-left">
          <span className="font-mono text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
            {product.category}
          </span>

          <h3 className="mt-1 text-[16px] font-medium text-[#2b313b] transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
            <Link href={productSlugHref}>{product.title}</Link>
          </h3>

          <div
            aria-label={`Rated ${product.rating} out of 5 stars`}
            className="mt-1.5 flex items-center gap-[1px]"
          >
            {Array.from({ length: 5 }, (_, idx) => (
              <MdStar
                key={idx}
                className={`size-[13px] ${
                  idx < product.rating ? "text-[#e38874]" : "text-[#d5dae2]"
                }`}
              />
            ))}
          </div>

          <div className="mt-2 flex items-center gap-2 font-mono text-[13px] tracking-[-0.01em]">
            {product.originalPrice ? (
              <>
                <span className="text-[#b0b7c3] line-through">
                  {formatPrice(product.originalPrice)}
                </span>
                <span className="font-medium text-[#242a33]">
                  {formatPrice(product.price)}
                </span>
              </>
            ) : (
              <span className="font-medium text-[#5c6573]">
                {formatPrice(product.price)}
              </span>
            )}
          </div>

          <p className="mt-2.5 max-w-[54ch] text-[13px] leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleQuickAdd}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12px] font-semibold text-primary-foreground shadow-xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              {isAdded ? (
                <>
                  <MdCheck className="size-3.5" />
                  <span>{t.product.added}</span>
                </>
              ) : (
                <>
                  <MdShoppingBag className="size-3.5" />
                  <span>{t.product.addToBag}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={
                isWishlisted
                  ? `Remove ${product.title} from wishlist`
                  : `Add ${product.title} to wishlist`
              }
              aria-pressed={isWishlisted}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#dfe4ed] bg-surface text-[#3d4750] transition-[transform,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              {isWishlisted ? (
                <MdFavorite className="size-4 text-[#e81b60]" />
              ) : (
                <MdFavoriteBorder className="size-4" />
              )}
            </button>

            <div className="flex items-center gap-1">
              {product.sizes.map((size) => (
                <span
                  key={size}
                  className="inline-flex h-6 min-w-6 items-center justify-center rounded-[2px] bg-background px-1.5 font-mono text-[10.5px] font-medium text-muted-foreground ring-1 ring-[#e5e9f0]"
                >
                  {size}
                </span>
              ))}
            </div>

            {product.swatches && product.swatches.length > 0 && (
              <div className="flex items-center gap-1.5">
                {product.swatches.map((swatch, sIdx) => {
                  const isSelected = activeSwatch === sIdx;
                  return (
                    <button
                      key={swatch.name}
                      type="button"
                      aria-label={`Select ${swatch.name} color`}
                      aria-pressed={isSelected}
                      onClick={() => setActiveSwatch(sIdx)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`size-2.5 cursor-pointer rounded-full transition-transform duration-150 ease-[var(--ease-out)] active:scale-90 ${
                        isSelected
                          ? "ring-1 ring-primary ring-offset-2 ring-offset-surface"
                          : "opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col">
      {/* Square Studio Image Tile */}
      <div className="relative aspect-square w-full overflow-hidden bg-[#eeeeef]">
        <Link href={productSlugHref} className="block h-full w-full">
          <Image
            src={product.image}
            alt={product.title}
            width={700}
            height={700}
            sizes="(max-width: 640px) 46vw, (max-width: 768px) 30vw, (max-width: 1024px) 28vw, 260px"
            unoptimized={
              product.image.startsWith("blob:") ||
              product.image.startsWith("/api/media/")
            }
            className="h-full w-full object-cover object-center transition-transform duration-300 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top-Left Badge ("Hot" or "Sale") */}
        {product.badge && (
          <span
            className={`absolute top-3 left-3 z-10 inline-flex items-center rounded-[2px] px-2.5 py-[3px] text-[10.5px] leading-none font-semibold tracking-[0.01em] text-white ${
              product.badge === "Hot" ? "bg-[#e81b60]" : "bg-[#f68c74]"
            }`}
          >
            {product.badge === "Hot" ? t.product.hot : t.product.sale}
          </span>
        )}

        {/* Top-Right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={
            isWishlisted
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute top-3 right-3 z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-xs backdrop-blur-md transition-[transform,opacity,color] duration-150 ease-[var(--ease-out)] active:scale-90 ${
            isWishlisted
              ? "text-[#e81b60] opacity-100"
              : "text-[#4a5260] opacity-100 sm:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#e81b60]"
          }`}
        >
          {isWishlisted ? (
            <MdFavorite className="size-4 text-[#e81b60]" />
          ) : (
            <MdFavoriteBorder className="size-4" />
          )}
        </button>

        {/* Subtle Pointer-Hover Quick Add Pill */}
        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label={`Add ${product.title} to bag`}
          className={`absolute inset-x-3 bottom-3 z-10 inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[11.5px] font-semibold shadow-sm backdrop-blur-md transition-[transform,opacity,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] ${
            isAdded
              ? "translate-y-0 bg-primary text-primary-foreground opacity-100"
              : "pointer-events-none translate-y-1.5 bg-white/95 text-foreground opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:pointer-events-auto [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
          }`}
        >
          {isAdded ? (
            <>
              <MdCheck className="size-3.5" />
              <span>{t.product.added}</span>
            </>
          ) : (
            <>
              <MdShoppingBag className="size-3.5" />
              <span>{t.product.addToBag}</span>
            </>
          )}
        </button>
      </div>

      {/* Left-Aligned Product Metadata */}
      <div className="mt-3 flex flex-col items-start text-left">
        <h3 className="line-clamp-1 text-[13px] font-medium text-[#2b313b] transition-colors duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
          <Link href={productSlugHref}>{product.title}</Link>
        </h3>

        {/* 5-Star Rating */}
        <div
          aria-label={`Rated ${product.rating} out of 5 stars`}
          className="mt-1 flex items-center gap-[1px]"
        >
          {Array.from({ length: 5 }, (_, idx) => (
            <MdStar
              key={idx}
              className={`size-[12px] ${
                idx < product.rating ? "text-[#e38874]" : "text-[#d5dae2]"
              }`}
            />
          ))}
        </div>

        {/* Price (Standard, Range, or Strikethrough + Active Sale Price) */}
        <div className="mt-1.5 flex items-center gap-2 font-mono text-[11.5px] tracking-[-0.01em]">
          {product.originalPrice ? (
            <>
              <span className="text-[#b0b7c3] line-through">
                {formatPrice(product.originalPrice)}
              </span>
              <span className="font-medium text-[#242a33]">
                {formatPrice(product.price)}
              </span>
            </>
          ) : (
            <span className="text-[#9ba3b0]">{formatPrice(product.price)}</span>
          )}
        </div>

        {/* Optional Color Swatches */}
        {product.swatches && product.swatches.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5">
            {product.swatches.map((swatch, sIdx) => {
              const isSelected = activeSwatch === sIdx;
              return (
                <button
                  key={swatch.name}
                  type="button"
                  aria-label={`Select ${swatch.name} color`}
                  aria-pressed={isSelected}
                  onClick={() => setActiveSwatch(sIdx)}
                  style={{ backgroundColor: swatch.hex }}
                  className={`size-2.5 cursor-pointer rounded-full transition-transform duration-150 ease-[var(--ease-out)] active:scale-90 ${
                    isSelected
                      ? "ring-1 ring-primary ring-offset-2 ring-offset-background"
                      : "opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}
