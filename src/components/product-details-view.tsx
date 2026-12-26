"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  FaFacebook,
  FaLinkedin,
  FaPinterest,
  FaTwitter,
} from "react-icons/fa";
import {
  MdAdd,
  MdCheck,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdFavorite,
  MdFavoriteBorder,
  MdKeyboardArrowDown,
  MdRemove,
  MdStar,
} from "react-icons/md";
import { AdditionalInfoComparison } from "@/components/additional-info-comparison";
import { useCurrency } from "@/components/currency-provider";
import { useLanguage } from "@/components/language-provider";
import { ProductCard } from "@/components/product-card";
import {
  DEFAULT_CRAFT_HIGHLIGHTS,
  DEFAULT_DESCRIPTION_HEADLINE,
  DETAIL_COLOR_OPTIONS,
  DETAIL_SIZES,
  getActiveUnitPriceLabel,
  getCompareAtPrice,
  getProductGallery,
  getProductSku,
  PRODUCT_TEXT_REVIEWS,
  RATING_DISTRIBUTION,
  type DetailSize,
} from "@/data/product-details";
import {
  getCustomAdminProductsServerSnapshot,
  loadCustomAdminProducts,
  subscribeCustomAdminProducts,
} from "@/data/admin-products";
import {
  addItemToCart,
  getCartServerSnapshot,
  isProductWishlisted,
  loadCartItems,
  subscribeCartStore,
  toggleProductWishlist,
} from "@/data/cart-store";
import {
  CATALOG_PRODUCTS,
  getProductHrefSlug,
  type ProductItem,
} from "@/data/products";

type DetailTab = "Description" | "Additional Information" | "Review";
type ReviewSort = "newest" | "highest" | "lowest";

const DETAIL_TABS: readonly DetailTab[] = [
  "Description",
  "Additional Information",
  "Review",
];

const REVIEW_SORT_OPTIONS: readonly { value: ReviewSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "highest", label: "Highest Rating" },
  { value: "lowest", label: "Lowest Rating" },
];

const SIZE_GUIDE_ROWS = [
  { size: "S", chest: "96 – 100 cm", shoulder: "43 cm", length: "71 cm" },
  { size: "M", chest: "102 – 106 cm", shoulder: "45 cm", length: "73 cm" },
  { size: "L", chest: "108 – 113 cm", shoulder: "47 cm", length: "76 cm" },
  { size: "XL", chest: "115 – 120 cm", shoulder: "49 cm", length: "78 cm" },
  { size: "XXL", chest: "122 – 128 cm", shoulder: "52 cm", length: "81 cm" },
  { size: "XXXL", chest: "130 – 136 cm", shoulder: "54 cm", length: "83 cm" },
] as const;

interface ProductDetailsViewProps {
  product: ProductItem;
}

export function ProductDetailsView({
  product: initialProduct,
}: ProductDetailsViewProps) {
  const { t } = useLanguage();
  const { formatPrice } = useCurrency();
  const customRows = useSyncExternalStore(
    subscribeCustomAdminProducts,
    loadCustomAdminProducts,
    getCustomAdminProductsServerSnapshot,
  );

  // When running outside workerd D1, pick up any local Admin Edit overrides for static catalog products
  const product = useMemo(() => {
    if (initialProduct.id.startsWith("draft-")) return initialProduct;
    const initialSlug = getProductHrefSlug(initialProduct).toLowerCase();
    const localOverride = customRows.find(
      (r) =>
        r.pdpProduct &&
        (r.slug.toLowerCase() === initialSlug ||
          r.uid.toLowerCase() === initialProduct.id.toLowerCase() ||
          r.storefrontId.toLowerCase() === initialProduct.id.toLowerCase()),
    );
    return localOverride?.pdpProduct ?? initialProduct;
  }, [initialProduct, customRows]);
  const gallery = useMemo(() => getProductGallery(product), [product]);
  const sku = useMemo(() => getProductSku(product), [product]);
  const activePrice = useMemo(
    () => getActiveUnitPriceLabel(product),
    [product],
  );
  const compareAtPrice = useMemo(() => getCompareAtPrice(product), [product]);

  const availableColors = useMemo(
    () =>
      product.detailColors && product.detailColors.length > 0
        ? product.detailColors
        : DETAIL_COLOR_OPTIONS,
    [product.detailColors],
  );
  const availableSizes = useMemo(
    () =>
      product.detailSizes && product.detailSizes.length > 0
        ? (product.detailSizes as readonly DetailSize[])
        : DETAIL_SIZES,
    [product.detailSizes],
  );

  const defaultColorName =
    availableColors.find((c) => product.colors.includes(c.name as never))
      ?.name ?? availableColors[0].name;
  const defaultSize: DetailSize =
    (product.sizes[product.sizes.length - 1] as DetailSize | undefined) ??
    availableSizes[0] ??
    "L";

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>(defaultColorName);
  const [selectedSize, setSelectedSize] = useState<DetailSize>(defaultSize);
  const [quantity, setQuantity] = useState(1);
  const cartItems = useSyncExternalStore(
    subscribeCartStore,
    loadCartItems,
    getCartServerSnapshot,
  );
  const isWishlisted = useMemo(
    () => isProductWishlisted(cartItems, product),
    [cartItems, product],
  );
  const [cartNotice, setCartNotice] = useState<"added" | "buying" | null>(null);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<DetailTab>("Review");
  const [reviewSort, setReviewSort] = useState<ReviewSort>("newest");
  const [isReviewSortOpen, setIsReviewSortOpen] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const reviewSortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isReviewSortOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        reviewSortRef.current &&
        !reviewSortRef.current.contains(event.target as Node)
      ) {
        setIsReviewSortOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsReviewSortOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isReviewSortOpen]);

  useEffect(() => {
    if (!isSizeGuideOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSizeGuideOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSizeGuideOpen]);

  const sortedReviews = useMemo(() => {
    const copy = [...PRODUCT_TEXT_REVIEWS];
    if (reviewSort === "highest") {
      return copy.sort((a, b) => b.rating - a.rating || a.monthsAgo - b.monthsAgo);
    }
    if (reviewSort === "lowest") {
      return copy.sort((a, b) => a.rating - b.rating || a.monthsAgo - b.monthsAgo);
    }
    return copy.sort((a, b) => a.monthsAgo - b.monthsAgo);
  }, [reviewSort]);

  const visibleReviews = showAllReviews
    ? sortedReviews
    : sortedReviews.slice(0, 4);

  const relatedProducts = useMemo(() => {
    const sameCat = CATALOG_PRODUCTS.filter(
      (item) => item.category === product.category && item.id !== product.id,
    );
    const others = CATALOG_PRODUCTS.filter(
      (item) => item.category !== product.category && item.id !== product.id,
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [product]);

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % gallery.length);
  };

  const handleClearOptions = () => {
    setSelectedColor(defaultColorName);
    setSelectedSize(defaultSize);
    setQuantity(1);
  };

  const triggerCartFeedback = (mode: "added" | "buying") => {
    addItemToCart({
      product,
      size: selectedSize,
      color: selectedColor,
      quantity,
      selectExclusively: mode === "buying",
    });
    setCartNotice(mode);
    window.setTimeout(() => {
      setCartNotice(null);
    }, 1600);
  };

  const tagsList =
    product.tags && product.tags.length > 0
      ? [...product.tags]
      : [
          product.category.replace("'s", ""),
          ...product.colors,
          "Handwoven",
          "Heritage",
        ];

  const isInStock = product.stock === undefined || product.stock > 0;
  const activeMainImg = gallery[activeImageIndex] ?? product.image;

  const currentReviewSortLabel =
    REVIEW_SORT_OPTIONS.find((opt) => opt.value === reviewSort)?.label ??
    "Newest";

  return (
    <div className="mx-auto w-full max-w-[1220px] px-6 pt-4 pb-20 sm:px-10 sm:pt-6 sm:pb-24 lg:px-12">
      {/* Upper 2-Column Product Hero */}
      <section
        aria-label="Product overview"
        className="grid grid-cols-1 gap-9 lg:grid-cols-[48%_1fr] lg:items-start lg:gap-12 xl:gap-14"
      >
        {/* Left: Main Image Stage + 4 Thumbnails */}
        <div className="flex flex-col">
          <div className="relative aspect-[4/4.45] w-full overflow-hidden bg-[#eeeeef]">
            <Image
              src={activeMainImg}
              alt={`${product.title} — view ${activeImageIndex + 1}`}
              width={900}
              height={1000}
              loading="eager"
              sizes="(max-width: 1024px) 92vw, 560px"
              unoptimized={
                activeMainImg.startsWith("blob:") ||
                activeMainImg.startsWith("/api/media/")
              }
              className="h-full w-full object-cover object-center"
            />

            {/* Left Square Arrow (Primary #0656BE fill) */}
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Previous product photo"
              className="absolute top-1/2 left-4 z-10 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[2px] bg-primary text-primary-foreground shadow-sm transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:size-11 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              <MdChevronLeft className="size-6" />
            </button>

            {/* Right Square Arrow (Crisp White fill) */}
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Next product photo"
              className="absolute top-1/2 right-4 z-10 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[2px] bg-surface text-[#181d25] shadow-sm transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:size-11 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
            >
              <MdChevronRight className="size-6" />
            </button>
          </div>

          {/* 4 Thumbnails Strip */}
          <div className="mt-3 grid grid-cols-4 gap-3">
            {gallery.map((imgSrc, idx) => {
              const isSelected = idx === activeImageIndex;
              return (
                <button
                  key={`${imgSrc}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  aria-pressed={isSelected}
                  className={`relative aspect-[4/4.45] cursor-pointer overflow-hidden bg-[#eeeeef] transition-opacity duration-150 ease-[var(--ease-out)] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                    isSelected
                      ? "ring-[1.5px] ring-[#181d25]"
                      : "opacity-80 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                  }`}
                >
                  <Image
                    src={imgSrc}
                    alt=""
                    width={220}
                    height={245}
                    sizes="130px"
                    unoptimized={
                      imgSrc.startsWith("blob:") ||
                      imgSrc.startsWith("/api/media/")
                    }
                    className="h-full w-full object-cover object-center"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Product Info & Purchase Controls */}
        <div className="flex flex-col items-start text-left">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/shop"
              className="text-[13px] text-muted-foreground transition-colors duration-150 hover:text-primary"
            >
              {product.category}
            </Link>
            {product.badge && (
              <span
                className={`inline-flex items-center rounded-[2px] px-2 py-[2px] text-[10.5px] leading-none font-semibold text-white ${
                  product.badge === "Hot" ? "bg-[#e81b60]" : "bg-[#f68c74]"
                }`}
              >
                {product.badge}
              </span>
            )}
          </div>

          <h1 className="mt-1 text-[26px] leading-tight font-semibold tracking-[-0.02em] text-[#181d25] sm:text-[30px]">
            {product.title}
          </h1>

          {/* Stars + Score + Review Count */}
          <div className="mt-2.5 flex items-center gap-2">
            <div
              aria-label="Rated 4.8 out of 5 stars"
              className="flex items-center gap-0.5"
            >
              {Array.from({ length: 5 }, (_, idx) => (
                <MdStar key={idx} className="size-[16px] text-[#e38874]" />
              ))}
            </div>
            <span className="text-[13px] font-semibold text-[#181d25]">
              4.8{" "}
              <span className="font-normal text-muted-foreground">
                (245 Review)
              </span>
            </span>
          </div>

          {/* Active Price + Strikethrough Original Price */}
          <div className="mt-4 flex items-baseline gap-3 font-mono">
            <span className="text-[24px] font-semibold tracking-[-0.02em] text-[#181d25] sm:text-[26px]">
              {formatPrice(activePrice)}
            </span>
            <span className="text-[19px] text-[#a5aebc] line-through sm:text-[21px]">
              {formatPrice(compareAtPrice)}
            </span>
          </div>

          {/* Short Garment Description */}
          <p className="mt-3.5 max-w-[54ch] text-[13.5px] leading-[1.68] text-[#5c6574]">
            {product.description}
            {!product.slug && (
              <>
                {" "}
                Woven on traditional narrow strip looms by master northern
                artisans for enduring structure and breathability.
              </>
            )}
          </p>

          {/* Color Swatches */}
          <div className="mt-6">
            <p className="text-[13px] text-muted-foreground">
              <span className="font-semibold text-[#181d25]">Color</span> :{" "}
              {selectedColor}
            </p>

            <div
              role="radiogroup"
              aria-label="Select garment color"
              className="mt-2.5 flex items-center gap-3"
            >
              {availableColors.map((color) => {
                const isSelected = selectedColor === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={color.name}
                    onClick={() => setSelectedColor(color.name)}
                    style={{ backgroundColor: color.hex }}
                    className={`size-5 cursor-pointer rounded-full transition-transform duration-150 ease-[var(--ease-out)] active:scale-90 focus-visible:outline-none ${
                      color.border ? "border border-[#cfd5e0]" : ""
                    } ${
                      isSelected
                        ? "ring-[1.5px] ring-[#181d25] ring-offset-2 ring-offset-background"
                        : "opacity-90 [@media(hover:hover)_and_(pointer:fine)]:hover:scale-105 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Size Boxes ("S, M, L, XL, XXL, XXXL") */}
          <div className="mt-5 w-full">
            <p className="text-[13px] text-muted-foreground">
              <span className="font-semibold text-[#181d25]">Size</span> :{" "}
              <span className="font-mono">{selectedSize}</span>
            </p>

            <div
              role="radiogroup"
              aria-label="Select size"
              className="mt-2.5 flex flex-wrap items-center gap-2"
            >
              {availableSizes.map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedSize(size)}
                    className={`inline-flex h-9 min-w-[50px] cursor-pointer items-center justify-center rounded-[3px] border px-3 font-mono text-[12px] font-medium transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-[#dfe4ed] bg-surface text-[#2b313b] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setIsSizeGuideOpen(true)}
              className="mt-3 inline-block cursor-pointer text-[12.5px] font-medium text-[#4a5260] underline underline-offset-3 transition-colors duration-150 hover:text-primary"
            >
              View Size Guide
            </button>
          </div>

          {/* Clear + In Stock Badge */}
          <div className="mt-3.5 flex items-center gap-3.5">
            <button
              type="button"
              onClick={handleClearOptions}
              className="inline-flex cursor-pointer items-center gap-1 text-[12.5px] text-[#4a5260] transition-colors duration-150 hover:text-primary"
            >
              <span className="underline underline-offset-3">Clear</span>
              <span aria-hidden="true" className="text-[14px] leading-none">
                &times;
              </span>
            </button>

            {isInStock ? (
              <span className="inline-flex items-center rounded-[3px] border border-[#34a874]/45 bg-[#eefaf4] px-2.5 py-0.5 text-[11.5px] font-medium text-[#218a5b]">
                In Stock
              </span>
            ) : (
              <span className="inline-flex items-center rounded-[3px] border border-[#e05252]/40 bg-[#fff5f5] px-2.5 py-0.5 text-[11.5px] font-medium text-[#c83232]">
                Out of Stock
              </span>
            )}
          </div>

          {/* Quantity + Add To Cart + Buy Now + Wishlist */}
          <div className="mt-5 flex w-full flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Quantity Stepper */}
            <div className="inline-flex h-11 items-center rounded-[3px] border border-[#dfe4ed] bg-surface">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-[#4a5260] transition-colors duration-150 hover:text-primary active:scale-90"
              >
                <MdRemove className="size-4" />
              </button>
              <span className="min-w-8 text-center font-mono text-[13px] font-semibold text-[#181d25] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-[#4a5260] transition-colors duration-150 hover:text-primary active:scale-90"
              >
                <MdAdd className="size-4" />
              </button>
            </div>

            {/* Add To Cart */}
            <button
              type="button"
              onClick={() => triggerCartFeedback("added")}
              className="inline-flex h-11 min-w-[136px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#181d25] px-6 text-[13px] font-semibold text-white transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:flex-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#2a313e]"
            >
              {cartNotice === "added" ? (
                <>
                  <MdCheck className="size-4" />
                  <span>Added</span>
                </>
              ) : (
                <span>{t.wishlist.addToCart}</span>
              )}
            </button>

            {/* Buy Now (Primary #0656BE) */}
            <Link
              href="/checkout"
              onClick={() => triggerCartFeedback("buying")}
              className="inline-flex h-11 min-w-[128px] flex-1 items-center justify-center gap-1.5 rounded-[3px] bg-primary px-6 text-[13px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] sm:flex-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              Buy Now
            </Link>

            {/* Wishlist Heart */}
            <button
              type="button"
              onClick={() =>
                toggleProductWishlist({
                  product,
                  size: selectedSize,
                  color: selectedColor,
                })
              }
              aria-label={
                isWishlisted ? "Remove from wishlist" : "Add to wishlist"
              }
              aria-pressed={isWishlisted}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#3d4750] transition-[transform,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              {isWishlisted ? (
                <MdFavorite className="size-5 text-[#e81b60]" />
              ) : (
                <MdFavoriteBorder className="size-5" />
              )}
            </button>
          </div>

          {/* SKU / Tags / Share Metadata */}
          <div className="mt-7 flex w-full flex-col gap-2 border-t border-[#e7ebf1] pt-5 text-[13px]">
            <p className="text-muted-foreground">
              <span className="font-semibold text-[#181d25]">SKU</span> :{" "}
              <span className="font-mono text-[12.5px] text-[#4a5260]">
                {sku}
              </span>
            </p>

            <p className="text-muted-foreground">
              <span className="font-semibold text-[#181d25]">Tags</span> :{" "}
              {tagsList.join(", ")}
            </p>

            <div className="mt-0.5 flex items-center gap-2.5">
              <span className="font-semibold text-[#181d25]">Share :</span>
              <div className="flex items-center gap-2.5 text-[#181d25]">
                <a
                  href="#share-facebook"
                  onClick={(e) => e.preventDefault()}
                  aria-label="Share on Facebook"
                  className="transition-colors duration-150 hover:text-primary"
                >
                  <FaFacebook className="size-4" />
                </a>
                <a
                  href="#share-pinterest"
                  onClick={(e) => e.preventDefault()}
                  aria-label="Share on Pinterest"
                  className="transition-colors duration-150 hover:text-primary"
                >
                  <FaPinterest className="size-4" />
                </a>
                <a
                  href="#share-linkedin"
                  onClick={(e) => e.preventDefault()}
                  aria-label="Share on LinkedIn"
                  className="transition-colors duration-150 hover:text-primary"
                >
                  <FaLinkedin className="size-4" />
                </a>
                <a
                  href="#share-twitter"
                  onClick={(e) => e.preventDefault()}
                  aria-label="Share on X"
                  className="transition-colors duration-150 hover:text-primary"
                >
                  <FaTwitter className="size-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Lower Tabs: Description | Additional Information | Review */}
      <section aria-label="Product details and reviews" className="mt-16 sm:mt-20">
        <div
          role="tablist"
          aria-label="Product information tabs"
          className="flex flex-wrap items-center justify-center gap-8 border-b border-[#e5e9f0] sm:gap-14"
        >
          {DETAIL_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab)}
                className={`relative cursor-pointer pb-3.5 text-[15.5px] transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none sm:text-[17px] ${
                  isActive
                    ? "font-semibold text-[#181d25] after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-primary"
                    : "font-medium text-[#8c95a4] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Description */}
        {activeTab === "Description" && (
          <div className="mx-auto max-w-3xl py-10 text-[14px] leading-[1.8] text-[#4e5766]">
            <h2 className="font-serif text-2xl tracking-[-0.015em] text-[#181d25] sm:text-3xl">
              {product.descriptionHeadline || DEFAULT_DESCRIPTION_HEADLINE}
            </h2>
            {product.descriptionHtml ? (
              <div
                className="tiptap-editor-content mt-4 space-y-3"
                dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
              />
            ) : (
              <>
                <p className="mt-4">
                  {product.description} Each {product.title.toLowerCase()}{" "}
                  begins as hand-spun cotton yarns dyed in small indigo, ochre,
                  and natural ecru batches before being woven into narrow
                  four-inch cloth strips known as <em>fugu</em>.
                </p>
                <p className="mt-4">
                  Master tailors join the strips edge to edge with reinforced
                  whip seams and finish the neckline with hand-worked geometric
                  embroidery. Because the cotton is dense yet open-spun, air
                  circulates naturally in warm weather while offering
                  substantial structure in cooler evenings.
                </p>
              </>
            )}
            <ul className="mt-6 grid grid-cols-1 gap-2.5 font-mono text-[12.5px] text-[#2b313b] sm:grid-cols-2">
              {(product.craftHighlights && product.craftHighlights.length > 0
                ? product.craftHighlights
                : DEFAULT_CRAFT_HIGHLIGHTS
              ).map((bullet, idx) => (
                <li key={`${bullet}-${idx}`}>&bull; {bullet}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Tab 2: Additional Information */}
        {activeTab === "Additional Information" && (
          <AdditionalInfoComparison product={product} sku={sku} />
        )}

        {/* Tab 3: Review (Text-Only — Zero Images or Videos) */}
        {activeTab === "Review" && (
          <div className="pt-9">
            {/* Rating Summary & 5-Star Distribution Bars */}
            <div className="mx-auto grid max-w-4xl grid-cols-1 items-center gap-8 border-b border-[#e8ecf2] pb-9 md:grid-cols-[230px_1fr] md:gap-10">
              {/* Left Score */}
              <div className="flex flex-col items-center justify-center text-center md:border-r md:border-[#e8ecf2] md:pr-8">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-[42px] leading-none font-semibold tracking-[-0.03em] text-[#181d25]">
                    4.8
                  </span>
                  <span className="text-[13.5px] font-medium text-[#4a5260]">
                    out of 5
                  </span>
                </div>

                <div
                  aria-label="4.8 out of 5 stars"
                  className="mt-2.5 flex items-center gap-1"
                >
                  {Array.from({ length: 5 }, (_, idx) => (
                    <MdStar key={idx} className="size-[17px] text-[#e38874]" />
                  ))}
                </div>

                <span className="mt-1.5 text-[12.5px] text-muted-foreground">
                  (107 Reviews)
                </span>
              </div>

              {/* Right Distribution Progress Bars */}
              <div className="flex flex-col gap-2.5">
                {RATING_DISTRIBUTION.map((row) => (
                  <div key={row.stars} className="flex items-center gap-3.5">
                    <span className="w-11 shrink-0 font-mono text-[12px] font-medium text-[#4a5260]">
                      {row.stars} Star
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#e6eaf0]">
                      <div
                        style={{ width: `${row.percent}%` }}
                        className="h-full rounded-full bg-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Review List Header & Sort Toolbar */}
            <div className="pt-8">
              <h2 className="text-[16px] font-semibold text-[#181d25]">
                Review List
              </h2>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
                <p className="text-[13px] text-[#4a5260] tabular-nums">
                  Showing 1-{visibleReviews.length} of 24 results
                </p>

                <div
                  ref={reviewSortRef}
                  className="flex items-center gap-2.5 text-[13px]"
                >
                  <span className="text-muted-foreground">Sort by :</span>

                  <div className="relative">
                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={isReviewSortOpen}
                      onClick={() => setIsReviewSortOpen((prev) => !prev)}
                      className="inline-flex h-9 min-w-[116px] cursor-pointer items-center justify-between gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] font-medium text-[#181d25] transition-colors duration-150 hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    >
                      <span>{currentReviewSortLabel}</span>
                      <MdKeyboardArrowDown
                        className={`size-4 text-muted-foreground transition-transform duration-150 ${
                          isReviewSortOpen ? "rotate-180 text-primary" : ""
                        }`}
                      />
                    </button>

                    {isReviewSortOpen && (
                      <ul
                        role="listbox"
                        aria-label="Sort customer reviews"
                        className="absolute top-full right-0 z-30 mt-1.5 min-w-[148px] origin-top-right rounded-[4px] bg-surface p-1.5 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.06]"
                      >
                        {REVIEW_SORT_OPTIONS.map((option) => {
                          const isSelected = option.value === reviewSort;
                          return (
                            <li key={option.value}>
                              <button
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setReviewSort(option.value);
                                  setIsReviewSortOpen(false);
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors duration-150 ${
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
              </div>

              {/* Strictly Text-Only Reviews List */}
              <div className="mt-4 divide-y divide-[#e8ecf2]">
                {visibleReviews.map((review) => (
                  <article key={review.id} className="py-7">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-[12px] font-semibold text-primary ring-1 ring-primary/15"
                        >
                          {review.initials}
                        </span>
                        <div className="flex flex-col">
                          <span className="text-[13.5px] font-semibold text-[#181d25]">
                            {review.author}
                          </span>
                          {review.verified && (
                            <span className="text-[12px] text-muted-foreground">
                              (Verified)
                            </span>
                          )}
                        </div>
                      </div>

                      <span className="shrink-0 text-[12.5px] text-muted-foreground">
                        {review.dateLabel}
                      </span>
                    </div>

                    <h3 className="mt-4 text-[14.5px] font-semibold text-[#181d25]">
                      {review.title}
                    </h3>

                    <p className="mt-2 max-w-[88ch] text-[13.5px] leading-[1.7] text-[#555e6d]">
                      {review.body}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <div
                        aria-label={`Rated ${review.scoreLabel} out of 5`}
                        className="flex items-center gap-0.5"
                      >
                        {Array.from({ length: 5 }, (_, idx) => (
                          <MdStar
                            key={idx}
                            className={`size-[14.5px] ${
                              idx < review.rating
                                ? "text-[#e38874]"
                                : "text-[#d5dae2]"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[12.5px] font-semibold text-[#181d25]">
                        {review.scoreLabel}
                      </span>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllReviews((prev) => !prev)}
                  className="cursor-pointer border-b-[1.5px] border-[#1f242d] pb-1 text-[11px] font-bold tracking-[0.14em] text-[#1f242d] uppercase transition-[color,border-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                >
                  {showAllReviews ? "SHOW FEWER REVIEWS" : "LOAD MORE REVIEWS"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Related Pieces Strip using Shared ProductCard */}
      <section
        aria-label="Related handwoven pieces"
        className="mt-20 border-t border-[#e5e9f0] pt-14"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-serif text-2xl tracking-[-0.015em] text-[#181d25] sm:text-3xl">
            You May Also Like
          </h2>
          <Link
            href="/shop"
            className="text-[13px] font-semibold text-primary transition-opacity duration-150 hover:opacity-80"
          >
            View all &rarr;
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-5 md:grid-cols-4 lg:gap-x-6">
          {relatedProducts.map((item) => (
            <ProductCard key={item.id} product={item} variant="grid" />
          ))}
        </div>
      </section>

      {/* Size Guide Modal */}
      {isSizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="D smocks size guide"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setIsSizeGuideOpen(false)}
            className="fixed inset-0 bg-[#181d25]/30 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-lg rounded-[4px] bg-surface p-6 shadow-2xl ring-1 ring-black/[0.06] sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-primary uppercase">
                  Garment Measurements
                </span>
                <h2 className="mt-0.5 font-serif text-2xl text-[#181d25]">
                  D smocks Size Guide
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setIsSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] bg-background text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <MdClose className="size-4.5" />
              </button>
            </div>

            <div className="mt-5 overflow-hidden rounded-[4px] border border-[#e7ebf1]">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-background font-mono text-[11px] text-muted-foreground uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Size</th>
                    <th className="px-4 py-2.5">Chest</th>
                    <th className="px-4 py-2.5">Shoulder</th>
                    <th className="px-4 py-2.5">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2f6] font-mono">
                  {SIZE_GUIDE_ROWS.map((row) => (
                    <tr
                      key={row.size}
                      className={
                        row.size === selectedSize
                          ? "bg-primary/6 font-semibold text-primary"
                          : "text-[#2b313b]"
                      }
                    >
                      <td className="px-4 py-2.5">{row.size}</td>
                      <td className="px-4 py-2.5">{row.chest}</td>
                      <td className="px-4 py-2.5">{row.shoulder}</td>
                      <td className="px-4 py-2.5">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
              Handwoven fugu cloth has zero synthetic stretch. If you prefer a
              draped ceremonial silhouette or fall between sizes, we recommend
              selecting one size up.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
