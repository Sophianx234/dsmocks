"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MdKeyboardArrowDown } from "react-icons/md";

const FOOTER_COLUMNS = [
  {
    heading: "HELP & INFORMATION",
    links: [
      { label: "Track Order", href: "#track-order" },
      { label: "Delivery & Returns", href: "#delivery-returns" },
      { label: "Premier Delivery", href: "#premier-delivery" },
      { label: "FAQs", href: "#faqs" },
    ],
  },
  {
    heading: "ABOUT D SMOCKS",
    links: [
      { label: "About Us", href: "#about" },
      { label: "Careers", href: "#careers" },
      { label: "Corporate", href: "#corporate" },
      { label: "Investors", href: "#investors" },
    ],
  },
  {
    heading: "ONLINE SHOP",
    links: [
      { label: "Smocks", href: "#men" },
      { label: "Dresses", href: "#woman" },
      { label: "Bags", href: "#bags" },
      { label: "Kufi Caps", href: "#caps" },
    ],
  },
] as const;

const LANGUAGES = ["English", "Français", "Twi"] as const;
const CURRENCIES = ["USD", "GBP", "GHS", "EUR"] as const;

function ScrollUpArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10 16.5V3.5M10 3.5L5.25 8.25M10 3.5L14.75 8.25"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Footer() {
  const [language, setLanguage] = useState<(typeof LANGUAGES)[number]>("English");
  const [currency, setCurrency] = useState<(typeof CURRENCIES)[number]>("USD");
  const [openMenu, setOpenMenu] = useState<"language" | "currency" | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        controlsRef.current &&
        !controlsRef.current.contains(event.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const scrollToTop = () => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <footer className="w-full bg-surface text-foreground">
      {/* Upper 5-Column Directory */}
      <div
        ref={controlsRef}
        className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-x-8 gap-y-10 px-6 pt-16 pb-14 sm:grid-cols-3 sm:px-10 sm:pt-20 sm:pb-16 lg:grid-cols-5 lg:px-16"
      >
        {FOOTER_COLUMNS.map((column) => (
          <div key={column.heading} className="flex flex-col">
            <h2 className="text-[11.5px] font-bold tracking-[0.08em] text-[#181d25] uppercase">
              {column.heading}
            </h2>
            <ul className="mt-6 flex flex-col gap-3 sm:mt-7">
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-[13.5px] text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Column 4: Language Selector */}
        <div className="relative flex flex-col items-start">
          <h2 className="text-[11.5px] font-bold tracking-[0.08em] text-[#181d25] uppercase">
            LANGUAGE
          </h2>

          <div className="relative mt-6 sm:mt-7">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openMenu === "language"}
              onClick={() =>
                setOpenMenu((prev) => (prev === "language" ? null : "language"))
              }
              className="group inline-flex cursor-pointer items-center gap-1 text-[13.5px] text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <span>{language}</span>
              <MdKeyboardArrowDown
                className={`size-4 text-icon-muted transition-transform duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary ${
                  openMenu === "language" ? "rotate-180 text-primary" : ""
                }`}
              />
            </button>

            {openMenu === "language" && (
              <ul
                role="listbox"
                aria-label="Select language"
                className="absolute top-full left-0 z-30 mt-2 min-w-[124px] origin-top-left rounded-xl bg-surface p-1.5 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.06]"
              >
                {LANGUAGES.map((item) => {
                  const isSelected = item === language;
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setLanguage(item);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors duration-150 ${
                          isSelected
                            ? "bg-primary/8 font-medium text-primary"
                            : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background"
                        }`}
                      >
                        {item}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Column 5: Currency Selector */}
        <div className="relative flex flex-col items-start">
          <h2 className="text-[11.5px] font-bold tracking-[0.08em] text-[#181d25] uppercase">
            CURRENCY
          </h2>

          <div className="relative mt-6 sm:mt-7">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openMenu === "currency"}
              onClick={() =>
                setOpenMenu((prev) => (prev === "currency" ? null : "currency"))
              }
              className="group inline-flex cursor-pointer items-center gap-1 font-mono text-[13px] text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <span>{currency}</span>
              <MdKeyboardArrowDown
                className={`size-4 text-icon-muted transition-transform duration-150 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary ${
                  openMenu === "currency" ? "rotate-180 text-primary" : ""
                }`}
              />
            </button>

            {openMenu === "currency" && (
              <ul
                role="listbox"
                aria-label="Select currency"
                className="absolute top-full left-0 z-30 mt-2 min-w-[104px] origin-top-left rounded-xl bg-surface p-1.5 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.14)] ring-1 ring-black/[0.06]"
              >
                {CURRENCIES.map((item) => {
                  const isSelected = item === currency;
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setCurrency(item);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left font-mono text-[12.5px] transition-colors duration-150 ${
                          isSelected
                            ? "bg-primary/8 font-medium text-primary"
                            : "text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background"
                        }`}
                      >
                        {item}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar + Right Scroll-to-Top Arrow */}
      <div className="border-t border-[#eceff4]">
        <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-6 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-16">
          <p className="text-[13px] text-muted-foreground">
            &copy; 2026{" "}
            <span className="font-semibold text-[#181d25]">D smocks</span>. All
            rights reserved.
          </p>

          <div className="flex items-center justify-between gap-6 sm:justify-end sm:pr-10">
            <div className="flex items-center gap-6">
              <Link
                href="#privacy"
                className="text-[13px] text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
              >
                Privacy Policy
              </Link>
              <Link
                href="#terms"
                className="text-[13px] text-muted-foreground transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
              >
                Terms of Use
              </Link>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll to top"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#a6afbd] transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-95 focus-visible:text-primary focus-visible:outline-none sm:absolute sm:top-2.5 sm:right-6 lg:right-10 [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <ScrollUpArrowIcon className="size-[18px]" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
