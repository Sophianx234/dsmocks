"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import {
  MdCheck,
  MdClose,
  MdFavoriteBorder,
  MdOutlineAccountBalanceWallet,
  MdOutlineLocalShipping,
  MdOutlineSupportAgent,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import {
  getCartServerSnapshot,
  isItemInCart,
  loadCartItems,
  subscribeCartStore,
  updateCartItems,
  type CartLineItem,
} from "@/data/cart-store";
import { ServiceHighlights } from "./service-highlights";

const FALLBACK_DATES = [
  "24 December 2026",
  "22 December 2026",
  "18 December 2026",
  "15 December 2026",
  "11 December 2026",
] as const;

const SERVICE_HIGHLIGHTS = [
  {
    title: "Free Delivery",
    subtitle: "Reliable delivery across all 16 regions of Ghana",
    Icon: MdOutlineLocalShipping,
  },
  {
    title: "Flexible Payment",
    subtitle: "Multiple secure payment options",
    Icon: MdOutlineAccountBalanceWallet,
  },
  {
    title: "24×7 Support",
    subtitle: "We support online all days.",
    Icon: MdOutlineSupportAgent,
  },
] as const;

function getItemDateAdded(index: number): string {
  return FALLBACK_DATES[index % FALLBACK_DATES.length];
}

function getWishlistShareUrl(): string {
  if (typeof window === "undefined") {
    return "https://dsmocks.com/wishlist";
  }
  return `${window.location.origin}/wishlist`;
}

export function WishlistView() {
  const { t } = useLanguage();
  const { formatAmount } = useCurrency();
  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const [copied, setCopied] = useState(false);

  const wishlistItems = useMemo(
    () => cartItems.filter((item) => item.saved),
    [cartItems],
  );

  const shareUrl = useSyncExternalStore(
    () => () => {},
    getWishlistShareUrl,
    () => "https://dsmocks.com/wishlist",
  );

  const handleAddToCart = (item: CartLineItem) => {
    updateCartItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? { ...entry, inCart: true, saved: false, selected: true }
          : entry,
      ),
    );
  };

  const handleAddAllToCart = () => {
    updateCartItems((prev) =>
      prev.map((entry) =>
        entry.saved
          ? { ...entry, inCart: true, saved: false, selected: true }
          : entry,
      ),
    );
  };

  const handleRemove = (id: string) => {
    updateCartItems((prev) =>
      prev.flatMap((entry) => {
        if (entry.id !== id) return [entry];
        if (!isItemInCart(entry)) return [];
        return [{ ...entry, saved: false }];
      }),
    );
  };

  const handleClearWishlist = () => {
    updateCartItems((prev) =>
      prev.flatMap((entry) => {
        if (!entry.saved) return [entry];
        if (!isItemInCart(entry)) return [];
        return [{ ...entry, saved: false }];
      }),
    );
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback silently if clipboard permission is unavailable
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 pt-6 pb-20 sm:px-10 sm:pt-8 sm:pb-24">
      {wishlistItems.length === 0 ? (
        <section
          aria-label="Empty wishlist"
          className="flex flex-col items-center justify-center rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-20 text-center"
        >
          <span className="mb-4 inline-flex size-12 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
            <MdFavoriteBorder className="size-6" />
          </span>
          <h1 className="font-serif text-3xl tracking-[-0.015em] text-[#141820]">
            {t.wishlist.emptyTitle}
          </h1>
          <p className="mt-2 max-w-md text-[13.5px] text-muted-foreground">
            {t.wishlist.emptyDesc}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/shop"
              className="inline-flex h-10 items-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              Browse Shop
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* Editorial Wishlist Table */}
          <section aria-label="Wishlist items" className="w-full">
            {/* Desktop Table Header Bar */}
            <div className="hidden grid-cols-[40px_minmax(220px,1.8fr)_105px_150px_110px_144px] items-center rounded-[3px] border border-[#d6e4f7] bg-[#eaf2fd] px-4 py-3.5 text-[13px] font-semibold text-[#141820] md:grid lg:grid-cols-[44px_minmax(260px,2fr)_120px_180px_130px_160px]">
              <div aria-hidden="true" />
              <div className="pr-4">{t.wishlist.product}</div>
              <div>{t.wishlist.price}</div>
              <div>{t.wishlist.dateAdded}</div>
              <div>{t.wishlist.stockStatus}</div>
              <div aria-hidden="true" />
            </div>

            {/* Mobile Header Bar */}
            <div className="flex items-center justify-between rounded-[3px] border border-[#d6e4f7] bg-[#eaf2fd] px-4 py-3 text-[13px] font-semibold text-[#141820] md:hidden">
              <span>{t.wishlist.product}</span>
              <span className="font-mono text-[12px] text-primary tabular-nums">
                {wishlistItems.length}{" "}
                {wishlistItems.length === 1 ? "item" : "items"}
              </span>
            </div>

            {/* Rows */}
            <ul className="divide-y divide-[#eaedf2] border-b border-[#eaedf2]">
              {wishlistItems.map((item, idx) => (
                <li
                  key={item.id}
                  className="grid grid-cols-1 gap-4 py-5 md:grid-cols-[40px_minmax(220px,1.8fr)_105px_150px_110px_144px] md:items-center md:gap-0 md:px-4 md:py-5 lg:grid-cols-[44px_minmax(260px,2fr)_120px_180px_130px_160px]"
                >
                  {/* Desktop Remove × */}
                  <div className="hidden items-center justify-start md:flex">
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] transition-colors hover:bg-[#fee2e2] hover:text-[#c83232]"
                    >
                      <MdClose className="size-4.5" />
                    </button>
                  </div>

                  {/* Product Thumbnail + Title + Color/Size */}
                  <div className="flex items-center justify-between gap-3 md:justify-start md:pr-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <Link
                        href={`/shop/${item.productId}`}
                        className="relative h-[78px] w-[68px] shrink-0 overflow-hidden rounded-[3px] bg-[#f3f5f8]"
                      >
                        <Image
                          src={item.image}
                          alt={item.title}
                          width={136}
                          height={156}
                          sizes="68px"
                          className="h-full w-full object-cover object-center transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.04]"
                        />
                      </Link>

                      <div className="min-w-0">
                        <Link
                          href={`/shop/${item.productId}`}
                          className="block truncate text-[14.5px] font-semibold text-[#141820] transition-colors hover:text-primary"
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-[12.5px] text-[#7c8594]">
                          Color : {item.color}
                          <span className="mx-2 text-[#cbd5e1]">|</span>
                          Size : {item.size}
                        </p>
                      </div>
                    </div>

                    {/* Mobile Remove × */}
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] transition-colors hover:bg-[#fee2e2] hover:text-[#c83232] md:hidden"
                    >
                      <MdClose className="size-4.5" />
                    </button>
                  </div>

                  {/* Mobile Meta Row / Desktop Individual Columns */}
                  <div className="flex flex-wrap items-center justify-between gap-3 md:contents">
                    {/* Price */}
                    <div className="font-mono text-[14px] font-medium text-[#141820] tabular-nums">
                      <span className="mr-1.5 font-sans text-[12px] text-[#8c95a4] md:hidden">
                        {t.wishlist.price}:
                      </span>
                      {formatAmount(item.unitPrice)}
                    </div>

                    {/* Date Added */}
                    <div className="text-[13px] text-[#4a5260]">
                      <span className="mr-1.5 text-[12px] text-[#8c95a4] md:hidden">
                        {t.wishlist.dateAdded}:
                      </span>
                      {getItemDateAdded(idx)}
                    </div>

                    {/* Stock Status */}
                    <div className="text-[13px] font-medium text-[#15803d]">
                      {t.product.inStock}
                    </div>
                  </div>

                  {/* Add to Cart Button */}
                  <div className="flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => handleAddToCart(item)}
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] md:w-auto md:min-w-[132px] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                    >
                      {t.wishlist.addToCart}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Bottom Toolbar: Wishlist Link + Copy | Clear Wishlist + Add All to Cart */}
          <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div></div>

            <div className="flex flex-wrap items-center gap-5 sm:justify-end">
              <button
                type="button"
                onClick={handleClearWishlist}
                className="cursor-pointer text-[13px] font-medium text-[#141820] underline underline-offset-4 transition-colors hover:text-[#c83232]"
              >
                {t.wishlist.clearWishlist}
              </button>
              <button
                type="button"
                onClick={handleAddAllToCart}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
              >
                {t.wishlist.addAllToCart}
              </button>
            </div>
          </div>
        </>
      )}

      <ServiceHighlights/>
    </main>
  );
}
