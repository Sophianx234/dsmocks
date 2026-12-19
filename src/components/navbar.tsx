"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  MdClose,
  MdMenu,
  MdPerson,
  MdSearch,
  MdShoppingCart,
} from "react-icons/md";

const NAV_LINKS = [
  { label: "Woman", href: "#woman", code: "01" },
  { label: "Men", href: "#men", code: "02" },
  { label: "Children", href: "#children", code: "03" },
] as const;

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDrawerOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-24 w-full max-w-[1440px] items-center justify-between gap-4 px-6 sm:px-10 lg:px-16">
          {/* Left: Hamburger Menu + Brand */}
          <div className="flex items-center gap-6 lg:gap-7">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open menu"
              aria-expanded={isDrawerOpen}
              className="-ml-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-icon-muted transition-colors hover:bg-surface hover:text-primary focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
            >
              <MdMenu className="size-[22px]" />
            </button>

            <Link
              href="/"
              onClick={() => setActiveCategory(null)}
              aria-label="D smocks home"
              className="inline-flex shrink-0 items-center transition-opacity hover:opacity-85"
            >
              <Image
                src="/imgs/logo2.png"
                alt="D smocks"
                width={1532}
                    height={320}
                loading="eager"
                className="h-8 w-auto object-contain sm:h-8"
              />
            </Link>
          </div>

          {/* Center-Left: Category Links */}
          <nav
            aria-label="Primary categories"
            className="hidden items-center gap-8 md:flex lg:gap-10"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeCategory === item.label;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setActiveCategory(item.label)}
                  className={`relative py-1 text-[13.5px] font-semibold transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:origin-center after:rounded-full after:bg-primary after:transition-transform ${
                    isActive
                      ? "text-primary after:scale-x-100"
                      : "text-[#525b68] after:scale-x-0 hover:text-primary hover:after:scale-x-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Center-Right: Search Pill */}
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="group hidden h-12 w-56 items-center gap-3 rounded-full bg-surface px-5 shadow-[0_2px_6px_rgba(38,51,77,0.02)] ring-1 ring-transparent transition-all focus-within:shadow-[0_4px_16px_rgba(6,86,190,0.08)] focus-within:ring-primary/25 sm:flex md:w-64 lg:w-[300px] xl:w-[330px]"
          >
            <MdSearch className="size-[20px] shrink-0 text-[#c7cdd8] transition-colors group-focus-within:text-primary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ..."
              aria-label="Search products"
              className="w-full bg-transparent text-[13px] font-medium text-foreground placeholder:text-[#86909e] focus:outline-none"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-icon-muted transition-colors hover:text-primary"
              >
                <MdClose className="size-4" />
              </button>
            )}
          </form>

          {/* Right: Account & Bag */}
          <div className="flex items-center gap-5 sm:gap-7 lg:gap-8">
            <Link
              href="#account"
              className="group inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <MdPerson className="size-[20px] text-icon-muted transition-colors group-hover:text-primary" />
              <span className="hidden sm:inline">Account</span>
            </Link>

            <Link
              href="#bag"
              className="group inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <MdShoppingCart className="size-[20px] text-icon-muted transition-colors group-hover:text-primary" />
              <span className="hidden sm:inline">Bag</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Slide-over Menu Drawer */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#1e293b]/20 backdrop-blur-[2px] transition-opacity"
            onClick={() => setIsDrawerOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col justify-between bg-surface p-7 shadow-2xl">
            <div className="flex flex-col gap-8">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-primary uppercase">
                    Directory
                  </span>
                  <Image
                    src="/imgs/logo2.png"
                    alt="D smocks"
                    width={1532}
                    height={340}
                    className="h-7 w-auto object-contain"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-background text-muted-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
                >
                  <MdClose className="size-5" />
                </button>
              </div>

              {/* Mobile Search inside Drawer */}
              <form
                role="search"
                onSubmit={(e) => e.preventDefault()}
                className="group flex h-11 items-center gap-3 rounded-full bg-background px-4 ring-1 ring-transparent transition-all focus-within:bg-surface focus-within:ring-primary/30 sm:hidden"
              >
                <MdSearch className="size-[19px] shrink-0 text-icon-muted group-focus-within:text-primary" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-[13px] font-medium text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
              </form>

              <nav aria-label="Drawer categories" className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive = activeCategory === item.label;
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => {
                        setActiveCategory(item.label);
                        setIsDrawerOpen(false);
                      }}
                      className={`group flex items-baseline justify-between rounded-xl px-3.5 py-3 transition-colors ${
                        isActive
                          ? "bg-primary/8 text-primary"
                          : "text-foreground hover:bg-background hover:text-primary"
                      }`}
                    >
                      <span className="text-[15px] font-semibold">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                        {item.code}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center justify-between border-t border-background pt-5">
              <Link
                href="#account"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
              >
                <MdPerson className="size-[19px] text-icon-muted" />
                Account
              </Link>
              <Link
                href="#bag"
                onClick={() => setIsDrawerOpen(false)}
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
              >
                <MdShoppingCart className="size-[19px] text-icon-muted" />
                Bag
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
