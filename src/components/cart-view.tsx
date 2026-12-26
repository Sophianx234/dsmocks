"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  MdAdd,
  MdCheck,
  MdDeleteOutline,
  MdFavorite,
  MdFavoriteBorder,
  MdKeyboardArrowDown,
  MdRemove,
} from "react-icons/md";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import {
  getCartServerSnapshot,
  isItemInCart,
  loadCartItems,
  saveCartItems,
  subscribeCartStore,
  updateCartItems,
  type CartLineItem,
} from "@/data/cart-store";
import {
  PRODUCT_COLORS,
  STANDARD_SIZES,
  type ProductColorName,
  type StandardSize,
} from "@/data/products";

function padTwo(value: number): string {
  if (value === 0) return "00";
  return String(value).padStart(2, "0");
}

export function CartView() {
  const { t } = useLanguage();
  const { formatAmount } = useCurrency();
  const router = useRouter();
  const storedItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const items = useMemo(
    () => storedItems.filter(isItemInCart),
    [storedItems],
  );
  const setItems = (
    updater:
      | readonly CartLineItem[]
      | ((prev: CartLineItem[]) => CartLineItem[]),
  ) => {
    if (typeof updater === "function") {
      updateCartItems(updater);
    } else {
      saveCartItems(updater);
    }
  };
  const [openDropdown, setOpenDropdown] = useState<{
    itemId: string;
    field: "color" | "size";
  } | null>(null);

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [checkoutStatus, setCheckoutStatus] = useState<
    "standard" | "member" | null
  >(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { authenticated?: boolean } | null) => {
        if (!cancelled) {
          setIsAuthenticated(Boolean(payload?.authenticated));
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!openDropdown) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (listRef.current && !listRef.current.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenDropdown(null);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openDropdown]);

  const allSelected =
    items.length > 0 && items.every((item) => item.selected);

  const summary = useMemo(() => {
    const selectedItems = items.filter((item) => item.selected);
    const totalCount = selectedItems.reduce(
      (sum, item) => sum + item.quantity,
      0,
    );
    const subtotal = selectedItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const delivery = totalCount > 0 ? 5.0 : 0.0;
    const taxes = totalCount > 0 ? 5.0 : 0.0;
    const discount =
      appliedPromo && subtotal > 0 ? Number((subtotal * 0.1).toFixed(2)) : 0.0;
    const finalPayment = Math.max(0, subtotal + delivery + taxes - discount);

    return {
      totalCount,
      subtotal,
      delivery,
      taxes,
      discount,
      finalPayment,
    };
  }, [items, appliedPromo]);

  const toggleSelectAll = () => {
    const nextValue = !allSelected;
    setItems((prev) =>
      prev.map((item) =>
        isItemInCart(item) ? { ...item, selected: nextValue } : item,
      ),
    );
  };

  const toggleItemSelected = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, selected: !item.selected } : item,
      ),
    );
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item,
      ),
    );
  };

  const updateColor = (id: string, color: ProductColorName) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, color } : item)),
    );
    setOpenDropdown(null);
  };

  const updateSize = (id: string, size: StandardSize) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, size } : item)),
    );
    setOpenDropdown(null);
  };

  const toggleSaved = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, saved: !item.saved } : item,
      ),
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        if (item.saved) return [{ ...item, inCart: false, selected: false }];
        return [];
      }),
    );
  };

  const handleDeleteAll = () => {
    setItems((prev) =>
      prev.flatMap((item) => {
        if (!isItemInCart(item)) return [item];
        if (item.saved) return [{ ...item, inCart: false, selected: false }];
        return [];
      }),
    );
    setAppliedPromo(null);
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      setAppliedPromo(null);
      return;
    }
    setAppliedPromo(trimmed);
  };

  const handleCheckout = (mode: "standard" | "member") => {
    if (summary.totalCount === 0) return;
    setCheckoutStatus(mode);
    router.push("/checkout");
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] flex-1 px-6 pt-4 pb-20 sm:px-10 sm:pt-6 sm:pb-24 lg:px-16">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_380px] lg:gap-0 xl:grid-cols-[1fr_410px]">
        {/* Left Column: CARTS List */}
        <section
          aria-label="Shopping cart items"
          ref={listRef}
          className="lg:pr-10 xl:pr-12"
        >
          {/* Header Row */}
          <div className="flex items-center justify-between gap-4 pb-6">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                role="checkbox"
                aria-checked={allSelected}
                aria-label="Select all cart items"
                onClick={toggleSelectAll}
                disabled={items.length === 0}
                className={`inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 ${
                  allSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-[#dcdfe6] bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary"
                }`}
              >
                {allSelected && <MdCheck className="size-3.5" />}
              </button>

              <div className="flex items-start gap-1.5">
                <h1 className="text-[21px] leading-none font-bold tracking-[-0.02em] text-[#141820] uppercase sm:text-[23px]">
                  CART
                </h1>
                <span className="-mt-1 font-mono text-[12px] font-semibold text-[#141820] tabular-nums">
                  {items.length > 0 ? padTwo(items.length) : ""}
                </span>
              </div>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={handleDeleteAll}
                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] text-[#d9383a] uppercase transition-opacity duration-150 hover:opacity-75 active:scale-97"
              >
                <MdDeleteOutline className="size-4" />
                <span>DELETE ALL</span>
              </button>
            )}
          </div>

          {/* Empty Cart State */}
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[4px] border border-[#e6eaf0] bg-surface px-6 py-16 text-center">
              <h2 className="font-serif text-3xl tracking-[-0.015em] text-[#141820]">
                Your bag is currently empty.
              </h2>
              <p className="mt-2 max-w-md text-[13.5px] text-muted-foreground">
                Explore our northern strip-woven tunics, tailored dresses, and
                handcrafted leather accessories.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/shop"
                  className="inline-flex h-10 items-center rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                >
                  Browse Shop
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-dotted divide-[#d8dee8]">
              {items.map((item) => {
                const lineTotal = formatAmount(item.unitPrice * item.quantity);
                const isColorOpen =
                  openDropdown?.itemId === item.id &&
                  openDropdown.field === "color";
                const isSizeOpen =
                  openDropdown?.itemId === item.id &&
                  openDropdown.field === "size";

                return (
                  <article
                    key={item.id}
                    className="flex items-center gap-3.5 py-6 first:pt-2 sm:gap-5"
                  >
                    {/* Left Selection Checkbox */}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.selected}
                      aria-label={`Select ${item.title}`}
                      onClick={() => toggleItemSelected(item.id)}
                      className={`inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-[transform,background-color,border-color] duration-150 ease-[var(--ease-out)] active:scale-90 ${
                        item.selected
                          ? "border-[#141820] bg-[#141820] text-white"
                          : "border-[#dcdfe6] bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary"
                      }`}
                    >
                      {item.selected && <MdCheck className="size-3.5" />}
                    </button>

                    {/* Square Studio Thumbnail */}
                    <Link
                      href={`/shop/${item.productId}`}
                      className="relative size-20 shrink-0 overflow-hidden rounded-[2px] bg-[#eeeeef] sm:size-24"
                    >
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={200}
                        height={200}
                        sizes="96px"
                        className="h-full w-full object-cover object-center transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:scale-[1.04]"
                      />
                    </Link>

                    {/* Item Details + Inline Controls */}
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      {/* Micro Category Tag */}
                      <div>
                        <span className="inline-flex items-center rounded-[2px] bg-[#eef0f4] px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-[0.08em] text-[#586170] uppercase">
                          {item.tag}
                        </span>
                      </div>

                      {/* Title + Right Line Price */}
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#141820] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary sm:text-[16px]">
                          <Link href={`/shop/${item.productId}`}>
                            {item.title}
                          </Link>
                        </h2>

                        <span className="shrink-0 font-mono text-[15px] font-semibold text-[#141820] tabular-nums sm:text-[16px]">
                          {lineTotal}
                        </span>
                      </div>

                      {/* Bottom Row: Color & Size Dropdowns + Trash / Save / Quantity Stepper */}
                      <div className="mt-0.5 flex flex-wrap items-center justify-between gap-3">
                        {/* Inline Color & Size Selectors */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px]">
                          {/* Color Selector */}
                          <div className="relative">
                            <button
                              type="button"
                              aria-haspopup="listbox"
                              aria-expanded={isColorOpen}
                              onClick={() =>
                                setOpenDropdown((prev) =>
                                  prev?.itemId === item.id &&
                                  prev.field === "color"
                                    ? null
                                    : { itemId: item.id, field: "color" },
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground transition-colors duration-150 hover:text-primary"
                            >
                              <span>Color :</span>
                              <span className="font-medium text-[#141820]">
                                {item.color}
                              </span>
                              <MdKeyboardArrowDown className="size-3.5 text-[#141820]" />
                            </button>

                            {isColorOpen && (
                              <ul
                                role="listbox"
                                aria-label="Change item color"
                                className="absolute top-full left-0 z-30 mt-1.5 min-w-[144px] origin-top-left rounded-[4px] bg-surface p-1.5 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.06]"
                              >
                                {PRODUCT_COLORS.map((col) => (
                                  <li key={col.name}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={col.name === item.color}
                                      onClick={() =>
                                        updateColor(item.id, col.name)
                                      }
                                      className={`flex w-full cursor-pointer items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                                        col.name === item.color
                                          ? "bg-primary/8 font-medium text-primary"
                                          : "text-foreground hover:bg-background"
                                      }`}
                                    >
                                      <span
                                        style={{ backgroundColor: col.hex }}
                                        className="size-2.5 shrink-0 rounded-full ring-1 ring-black/10"
                                      />
                                      <span>{col.name}</span>
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          {/* Size Selector */}
                          <div className="relative">
                            <button
                              type="button"
                              aria-haspopup="listbox"
                              aria-expanded={isSizeOpen}
                              onClick={() =>
                                setOpenDropdown((prev) =>
                                  prev?.itemId === item.id &&
                                  prev.field === "size"
                                    ? null
                                    : { itemId: item.id, field: "size" },
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 text-muted-foreground transition-colors duration-150 hover:text-primary"
                            >
                              <span>Size :</span>
                              <span className="font-mono text-[12px] font-medium text-[#141820]">
                                {item.size}
                              </span>
                              <MdKeyboardArrowDown className="size-3.5 text-[#141820]" />
                            </button>

                            {isSizeOpen && (
                              <ul
                                role="listbox"
                                aria-label="Change item size"
                                className="absolute top-full left-0 z-30 mt-1.5 min-w-[92px] origin-top-left rounded-[4px] bg-surface p-1.5 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.06]"
                              >
                                {STANDARD_SIZES.map((sz) => (
                                  <li key={sz}>
                                    <button
                                      type="button"
                                      role="option"
                                      aria-selected={sz === item.size}
                                      onClick={() => updateSize(item.id, sz)}
                                      className={`flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left font-mono text-[12px] transition-colors ${
                                        sz === item.size
                                          ? "bg-primary/8 font-medium text-primary"
                                          : "text-foreground hover:bg-background"
                                      }`}
                                    >
                                      {sz}
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {/* Right Micro-Actions: Delete | Save + Pill Stepper */}
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 text-[#9ca4b3]">
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.title}`}
                              className="cursor-pointer transition-colors duration-150 hover:text-[#d9383a]"
                            >
                              <MdDeleteOutline className="size-4" />
                            </button>

                            <span
                              aria-hidden="true"
                              className="h-3 w-px bg-[#dfe4ed]"
                            />

                            <button
                              type="button"
                              onClick={() => toggleSaved(item.id)}
                              aria-label={
                                item.saved
                                  ? `Unsave ${item.title}`
                                  : `Save ${item.title} for later`
                              }
                              aria-pressed={item.saved}
                              className="cursor-pointer transition-colors duration-150 hover:text-primary"
                            >
                              {item.saved ? (
                                <MdFavorite className="size-4 text-[#e81b60]" />
                              ) : (
                                <MdFavoriteBorder className="size-4" />
                              )}
                            </button>
                          </div>

                          {/* Quantity Stepper (- 01 +) */}
                          <div className="inline-flex h-8 items-center rounded-[3px] border border-[#dfe4ed] bg-surface">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              aria-label="Decrease quantity"
                              className="inline-flex h-full w-7 cursor-pointer items-center justify-center text-[#3d4750] transition-colors duration-150 hover:text-primary active:scale-90"
                            >
                              <MdRemove className="size-3.5" />
                            </button>

                            <span className="min-w-6 text-center font-mono text-[12px] font-semibold text-[#141820] tabular-nums">
                              {padTwo(item.quantity)}
                            </span>

                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              aria-label="Increase quantity"
                              className="inline-flex h-full w-7 cursor-pointer items-center justify-center text-[#3d4750] transition-colors duration-150 hover:text-primary active:scale-90"
                            >
                              <MdAdd className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: SUMMARY Panel */}
        <aside
          aria-label="Order summary"
          className="border-t border-[#e5e9f0] pt-8 lg:border-t-0 lg:border-l lg:border-[#e5e9f0] lg:pt-0 lg:pl-10 xl:pl-12"
        >
          <div className="lg:sticky lg:top-28">
            <h2 className="text-[21px] leading-none font-bold tracking-[-0.02em] text-[#141820] uppercase sm:text-[23px]">
              {t.cart.orderSummary}
            </h2>

            {/* Summary Box */}
            <div className="mt-6 rounded-[4px] border border-[#e6eaf0] bg-surface p-6">
              {/* Group 1: Items, Sub total, Est. Delivery */}
              <div className="flex flex-col gap-3 border-b border-dotted border-[#d8dee8] pb-4 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Total items</span>
                  <span className="font-mono font-semibold text-[#141820] tabular-nums">
                    {padTwo(summary.totalCount)}{" "}
                    {summary.totalCount === 1 ? "Item" : "Items"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.cart.subtotal}</span>
                  <span className="font-mono font-semibold text-[#141820] tabular-nums">
                    {formatAmount(summary.subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.cart.delivery}</span>
                  <span className="font-mono font-semibold text-[#141820] tabular-nums">
                    {formatAmount(summary.delivery)}
                  </span>
                </div>
              </div>

              {/* Group 2: Taxes & Discount */}
              <div className="flex flex-col gap-3 border-b border-dotted border-[#d8dee8] py-4 text-[13.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.cart.taxes}</span>
                  <span className="font-mono font-semibold text-[#d9383a] tabular-nums">
                    +{formatAmount(summary.taxes)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {t.cart.discount}{appliedPromo ? ` (${appliedPromo})` : ""}
                  </span>
                  <span className="font-mono font-semibold text-[#1f9d55] tabular-nums">
                    -{formatAmount(summary.discount)}
                  </span>
                </div>
              </div>

              {/* Group 3: Final payment */}
              <div className="flex items-center justify-between pt-4">
                <span className="text-[14.5px] font-medium text-[#2b313b]">
                  {t.cart.total}
                </span>
                <span className="font-mono text-[18px] font-bold text-[#141820] tabular-nums">
                  {formatAmount(summary.finalPayment)}
                </span>
              </div>

              {/* Promo Code Input */}
              <form
                onSubmit={handleApplyPromo}
                className="mt-5 flex h-11 items-center rounded-[3px] border border-[#dfe4ed] bg-background pr-1.5 pl-3.5 transition-[border-color,box-shadow,background-color] duration-150 focus-within:border-primary/50 focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/15"
              >
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder={t.cart.promoPlaceholder}
                  aria-label={t.cart.promoPlaceholder}
                  className="w-full bg-transparent text-[12.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                />

                <button
                  type="submit"
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-[2px] bg-[#181d25] px-4 font-mono text-[11px] font-semibold tracking-[0.06em] text-white uppercase transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary"
                >
                  {t.cart.apply}
                </button>
              </form>
            </div>

            {/* Full-Width Action Buttons */}
            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                disabled={summary.totalCount === 0}
                onClick={() => handleCheckout("standard")}
                className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-primary font-mono text-[12px] font-semibold tracking-[0.08em] text-primary-foreground uppercase transition-[transform,background-color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
              >
                {checkoutStatus === "standard" ? (
                  <>
                    <MdCheck className="size-4" />
                    <span>{t.cart.proceedToCheckout}</span>
                  </>
                ) : (
                  <span>{t.cart.proceedToCheckout}</span>
                )}
              </button>

              {isAuthenticated === false && (
                <button
                  type="button"
                  disabled={summary.totalCount === 0}
                  onClick={() => handleCheckout("member")}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface font-mono text-[12px] font-semibold tracking-[0.08em] text-[#181d25] uppercase transition-[transform,border-color,color,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                >
                  {checkoutStatus === "member" ? (
                    <>
                      <MdCheck className="size-4" />
                      <span>{t.cart.memberCheckout}</span>
                    </>
                  ) : (
                    <span>{t.cart.memberCheckout}</span>
                  )}
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
