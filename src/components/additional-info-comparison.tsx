"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_CARE_BULLETS,
  DEFAULT_DETAILS_BULLETS,
  DETAIL_COLOR_OPTIONS,
  DETAIL_SIZES,
  getDefaultSizeAndFitBullets,
} from "@/data/product-details";
import type { ProductItem } from "@/data/products";

type SpecSubTab = "DETAILS" | "SIZE & FIT" | "CARE";

const SPEC_SUB_TABS: readonly SpecSubTab[] = ["DETAILS", "SIZE & FIT", "CARE"];

function HandloomSwatchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.5 6.5C14.2 8.1 21.8 8.1 23.5 6.5L28 9.8C26.3 12.2 26.5 16.2 28.4 18.8L26.2 21.5C24.7 22.8 24.9 26.4 26.8 28.3L23.2 30.2C20.6 28.9 15.4 28.9 12.8 30.2L9.2 28.3C11.1 26.4 11.3 22.8 9.8 21.5L7.6 18.8C9.5 16.2 9.7 12.2 8 9.8L12.5 6.5Z"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function BotanicalDyeSwatchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12.5 6.5C14.2 8.1 21.8 8.1 23.5 6.5L28 9.8C26.3 12.2 26.5 16.2 28.4 18.8L26.2 21.5C24.7 22.8 24.9 26.4 26.8 28.3L23.2 30.2C20.6 28.9 15.4 28.9 12.8 30.2L9.2 28.3C11.1 26.4 11.3 22.8 9.8 21.5L7.6 18.8C9.5 16.2 9.7 12.2 8 9.8L12.5 6.5Z"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.2 21.2C15.2 17.6 18.2 15.2 21.4 15.2C21.4 18.4 19 21.2 15.2 21.2ZM15.2 21.2L19.2 17.3"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CertifiedAtelierIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      {/* Chimney + Sawtooth Atelier Roof */}
      <path
        d="M11 19V7.5H14.5V19M14.5 19V14L21.5 18.5V14L29 18.5V28.5H16.5"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Certification Badge + Check + Ribbons */}
      <circle cx="11.5" cy="23.5" r="4.3" strokeWidth="1.35" />
      <path
        d="M9.8 23.5L11 24.7L13.4 22.3"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.8 27.4L9 31.2L11.5 29.8L14 31.2L13.2 27.4"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrossMarkIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface AdditionalInfoComparisonProps {
  product: ProductItem;
  sku: string;
}

export function AdditionalInfoComparison({
  product,
  sku,
}: AdditionalInfoComparisonProps) {
  const [subTab, setSubTab] = useState<SpecSubTab>("DETAILS");
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const infoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isInfoOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (infoRef.current && !infoRef.current.contains(event.target as Node)) {
        setIsInfoOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsInfoOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isInfoOpen]);

  const ourPrice = product.numericPrice;
  const customCompare = product.beyondCompare;
  const boutiquePrice =
    customCompare?.boutiquePrice && customCompare.boutiquePrice > 0
      ? customCompare.boutiquePrice
      : Math.round(ourPrice * 2.85);
  const importPrice =
    customCompare?.importPrice && customCompare.importPrice > 0
      ? customCompare.importPrice
      : Math.round(ourPrice * 5.6);
  const couturePrice =
    customCompare?.couturePrice && customCompare.couturePrice > 0
      ? customCompare.couturePrice
      : Math.round(ourPrice * 8.4);
  const freeShippingEnabled = customCompare?.freeShipping ?? true;
  const returnWindowDays = customCompare?.returnWindowDays ?? 365;

  const boutiqueSavings = Math.max(
    0,
    Math.round(((boutiquePrice - ourPrice) / boutiquePrice) * 100),
  );
  const importSavings = Math.max(
    0,
    Math.round(((importPrice - ourPrice) / importPrice) * 100),
  );
  const coutureSavings = Math.max(
    0,
    Math.round(((couturePrice - ourPrice) / couturePrice) * 100),
  );

  const effectiveSizes =
    product.detailSizes && product.detailSizes.length > 0
      ? product.detailSizes
      : DETAIL_SIZES;
  const effectiveColorNames =
    product.detailColors && product.detailColors.length > 0
      ? product.detailColors.map((c) => c.name)
      : DETAIL_COLOR_OPTIONS.map((c) => c.name);

  const bulletsByTab: Record<SpecSubTab, readonly string[]> = {
    DETAILS:
      product.detailsBullets && product.detailsBullets.length > 0
        ? product.detailsBullets
        : DEFAULT_DETAILS_BULLETS,
    "SIZE & FIT":
      product.sizeAndFitBullets && product.sizeAndFitBullets.length > 0
        ? product.sizeAndFitBullets
        : getDefaultSizeAndFitBullets(
            product.category,
            effectiveSizes,
            effectiveColorNames,
            sku,
          ),
    CARE:
      product.careBullets && product.careBullets.length > 0
        ? product.careBullets
        : DEFAULT_CARE_BULLETS,
  };

  return (
    <div className="py-10 sm:py-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.08fr] lg:gap-0">
        {/* Left Column: DETAILS / SIZE & FIT / CARE + Bullets + 3 Craft Icons */}
        <div className="flex flex-col justify-between lg:pr-12">
          <div>
            {/* Sub-tab Header */}
            <div
              role="tablist"
              aria-label="Specification categories"
              className="flex flex-wrap items-center gap-5 sm:gap-6"
            >
              {SPEC_SUB_TABS.map((tab) => {
                const isActive = subTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSubTab(tab)}
                    className={`cursor-pointer text-[11.5px] tracking-[0.12em] uppercase transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none ${
                      isActive
                        ? "font-semibold text-[#181d25]"
                        : "font-medium text-[#b4bbc6] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Bulleted Specification List */}
            <ul className="mt-7 flex flex-col gap-2 text-[13px] leading-[1.65] text-[#2b313b]">
              {bulletsByTab[subTab].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] size-1 shrink-0 rounded-full bg-[#181d25]"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 3 Minimalist Line-Art Craft Certifications */}
          <div className="mt-10 grid grid-cols-3 gap-4 pt-2 text-center">
            <div className="flex flex-col items-center">
              <HandloomSwatchIcon className="size-9 text-[#181d25]" />
              <span className="mt-2.5 max-w-[125px] text-[10px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase">
                100% HAND-LOOMED STRIP COTTON
              </span>
            </div>

            <div className="flex flex-col items-center">
              <BotanicalDyeSwatchIcon className="size-9 text-[#181d25]" />
              <span className="mt-2.5 max-w-[130px] text-[10px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase">
                SMALL-BATCH COLORFAST VAT CERTIFIED
              </span>
            </div>

            <div className="flex flex-col items-center">
              <CertifiedAtelierIcon className="size-9 text-[#181d25]" />
              <span className="mt-2.5 max-w-[135px] text-[10px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase">
                PRODUCED IN FAIR-TRADE LOOM ATELIER
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: BEYOND COMPARE + 5-Column Brand Comparison Chart */}
        <div className="border-t border-[#dfe4ec] pt-10 lg:border-t-0 lg:border-l lg:border-[#dfe4ec] lg:pt-0 lg:pl-12">
          {/* Header + Info Tooltip */}
          <div ref={infoRef} className="relative flex items-center gap-2">
            <h3 className="text-[11.5px] font-semibold tracking-[0.12em] text-[#181d25] uppercase">
              BEYOND COMPARE
            </h3>

            <button
              type="button"
              aria-label="How we compare prices"
              aria-expanded={isInfoOpen}
              onClick={() => setIsInfoOpen((prev) => !prev)}
              className="inline-flex size-5 cursor-pointer items-center justify-center rounded-full bg-[#242933] font-serif text-[12.5px] leading-none font-semibold italic text-white transition-colors duration-150 hover:bg-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              i
            </button>

            {isInfoOpen && (
              <div
                role="tooltip"
                className="absolute top-full left-0 z-30 mt-2.5 w-72 origin-top-left rounded-[4px] bg-surface p-3.5 text-[12px] leading-relaxed text-[#3d4750] shadow-[0_14px_32px_-8px_rgba(15,23,42,0.16)] ring-1 ring-black/[0.06]"
              >
                We partner directly with northern weaving collectives and ship
                straight from our atelier — cutting out middleman distributors
                and traditional 4&times;&ndash;8&times; boutique markups.
              </div>
            )}
          </div>

          {/* Comparison Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[475px] border-collapse text-center">
              <thead>
                <tr className="border-b border-[#dfe4ec]">
                  <th className="w-[26%] pb-4 text-left font-normal" />
                  <th className="w-[18.5%] rounded-t-[3px] bg-primary/[0.055] px-2 pt-4 pb-4 text-[10.5px] leading-[1.3] font-bold tracking-[0.08em] text-primary uppercase">
                    D SMOCKS
                  </th>
                  <th className="w-[18.5%] px-2 pt-4 pb-4 text-[10.5px] leading-[1.3] font-semibold tracking-[0.07em] text-[#2b313b] uppercase">
                    HERITAGE BOUTIQUE
                  </th>
                  <th className="w-[18.5%] px-2 pt-4 pb-4 text-[10.5px] leading-[1.3] font-semibold tracking-[0.07em] text-[#2b313b] uppercase">
                    ATELIER IMPORT
                  </th>
                  <th className="w-[18.5%] px-2 pt-4 pb-4 text-[10.5px] leading-[1.3] font-semibold tracking-[0.07em] text-[#2b313b] uppercase">
                    COUTURE HOUSE
                  </th>
                </tr>
              </thead>

              <tbody className="text-[12px] text-[#2b313b]">
                {/* Row 1: PRICE */}
                <tr className="border-b border-[#dfe4ec]">
                  <th
                    scope="row"
                    className="py-5 pr-3 text-left text-[10.5px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase"
                  >
                    PRICE
                  </th>
                  <td className="bg-primary/[0.055] px-2 py-5 font-mono font-semibold text-[#181d25] tabular-nums">
                    £{ourPrice.toFixed(2)}
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    £{boutiquePrice.toFixed(2)}
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    £{importPrice.toLocaleString("en-GB", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    £{couturePrice.toLocaleString("en-GB", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                </tr>

                {/* Row 2: SAVINGS (%) */}
                <tr className="border-b border-[#dfe4ec]">
                  <th
                    scope="row"
                    className="py-5 pr-3 text-left text-[10.5px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase"
                  >
                    SAVINGS (%)
                  </th>
                  <td className="bg-primary/[0.055] px-2 py-5">
                    <span
                      aria-label="Direct atelier baseline price"
                      className="mx-auto block size-3.5 rounded-full bg-primary"
                    />
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    {boutiqueSavings}%
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    {importSavings}%
                  </td>
                  <td className="px-2 py-5 font-mono tabular-nums">
                    {coutureSavings}%
                  </td>
                </tr>

                {/* Row 3: 100% HAND-LOOMED STRIP COTTON */}
                <tr className="border-b border-[#dfe4ec]">
                  <th
                    scope="row"
                    className="py-5 pr-3 text-left text-[10.5px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase"
                  >
                    100% HAND-LOOMED
                    <br />
                    STRIP COTTON
                  </th>
                  <td className="bg-primary/[0.055] px-2 py-5">
                    {freeShippingEnabled ? (
                      <span
                        aria-label="Included"
                        className="mx-auto block size-3.5 rounded-full bg-primary"
                      />
                    ) : (
                      <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                    )}
                  </td>
                  <td className="px-2 py-5">
                    <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                  </td>
                  <td className="px-2 py-5">
                    <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                  </td>
                  <td className="px-2 py-5">
                    <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                  </td>
                </tr>

                {/* Row 4: FREE SHIPPING */}
                <tr className="border-b border-[#dfe4ec]">
                  <th
                    scope="row"
                    className="py-5 pr-3 text-left text-[10.5px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase"
                  >
                    FREE SHIPPING
                  </th>
                  <td className="bg-primary/[0.055] px-2 py-5">
                    {freeShippingEnabled ? (
                      <span
                        aria-label="Included"
                        className="mx-auto block size-3.5 rounded-full bg-primary"
                      />
                    ) : (
                      <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                    )}
                  </td>
                  <td className="px-2 py-5">
                    <CrossMarkIcon className="mx-auto size-3.5 text-[#181d25]" />
                  </td>
                  <td className="px-2 py-5">
                    <span
                      aria-label="Threshold required"
                      className="mx-auto block size-3.5 rounded-full bg-[#c9cfd8]"
                    />
                  </td>
                  <td className="px-2 py-5">
                    <span
                      aria-label="Threshold required"
                      className="mx-auto block size-3.5 rounded-full bg-[#c9cfd8]"
                    />
                  </td>
                </tr>

                {/* Row 5: FREE RETURNS */}
                <tr>
                  <th
                    scope="row"
                    className="py-5 pr-3 text-left text-[10.5px] leading-[1.35] font-semibold tracking-[0.07em] text-[#181d25] uppercase"
                  >
                    FREE RETURNS
                  </th>
                  <td className="rounded-b-[3px] bg-primary/[0.055] px-2 py-5 font-mono font-medium text-[#181d25]">
                    {returnWindowDays} days
                  </td>
                  <td className="px-2 py-5 font-mono">30 days</td>
                  <td className="px-2 py-5 font-mono">15 days</td>
                  <td className="px-2 py-5 font-mono">14 days</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
