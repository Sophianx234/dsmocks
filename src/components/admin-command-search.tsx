"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MdArrowForward,
  MdClose,
  MdOutlineGroup,
  MdOutlineHome,
  MdOutlineLocalShipping,
  MdOutlineSettings,
  MdOutlineShoppingBag,
  MdOutlineShoppingCart,
  MdSearch,
} from "react-icons/md";

interface SearchOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  total: number;
  status: string;
}

interface SearchProductRow {
  id: string;
  slug: string;
  sku: string;
  title: string;
  category: string;
  price: number;
  primaryImageUrl: string;
}

interface SearchCustomerRow {
  id: string;
  name: string;
  email: string;
  location: string;
}

interface CommandResult {
  key: string;
  group: "Pages" | "Orders" | "Products" | "Customers";
  title: string;
  subtitle: string;
  meta?: string;
  href: string;
  image?: string;
  Icon?: React.ComponentType<{ className?: string }>;
}

const QUICK_PAGES: readonly CommandResult[] = [
  {
    key: "pg-overview",
    group: "Pages",
    title: "Overview",
    subtitle: "Live dashboard metrics & alerts",
    href: "/admin",
    Icon: MdOutlineHome,
  },
  {
    key: "pg-orders",
    group: "Pages",
    title: "Orders",
    subtitle: "Manage fulfillment & tracking timeline",
    href: "/admin/orders",
    Icon: MdOutlineShoppingCart,
  },
  {
    key: "pg-products",
    group: "Pages",
    title: "Products",
    subtitle: "Catalog inventory & pricing",
    href: "/admin/products",
    Icon: MdOutlineShoppingBag,
  },
  {
    key: "pg-customers",
    group: "Pages",
    title: "Customers",
    subtitle: "Buyer directory by Ghana region",
    href: "/admin/customers",
    Icon: MdOutlineGroup,
  },
  {
    key: "pg-delivery",
    group: "Pages",
    title: "Delivery",
    subtitle: "Ghana region fees & dispatch contacts",
    href: "/admin/delivery",
    Icon: MdOutlineLocalShipping,
  },
  {
    key: "pg-settings",
    group: "Pages",
    title: "Settings",
    subtitle: "Profile, password & team invitations",
    href: "/admin/settings",
    Icon: MdOutlineSettings,
  },
];

export function AdminCommandSearch() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [orders, setOrders] = useState<SearchOrderRow[]>([]);
  const [products, setProducts] = useState<SearchProductRow[]>([]);
  const [customers, setCustomers] = useState<SearchCustomerRow[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (event.key === "Escape" && isOpen) {
        event.preventDefault();
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [isOpen]);

  // Focus input and lazy-load live system records when modal opens
  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => inputRef.current?.focus(), 20);
    if (loaded) return;

    let cancelled = false;
    void Promise.all([
      fetch("/api/orders", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/products", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch("/api/customers", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([ordData, prodData, custData]) => {
      if (cancelled) return;
      const ordList = (ordData as { orders?: SearchOrderRow[] } | null)?.orders;
      const prodList = (prodData as { products?: SearchProductRow[] } | null)
        ?.products;
      const custList = (custData as { customers?: SearchCustomerRow[] } | null)
        ?.customers;
      if (Array.isArray(ordList)) setOrders(ordList);
      if (Array.isArray(prodList)) setProducts(prodList);
      if (Array.isArray(custList)) setCustomers(custList);
      setLoaded(true);
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen, loaded]);

  const results = useMemo<CommandResult[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...QUICK_PAGES];

    const matched: CommandResult[] = [];

    for (const o of orders) {
      if (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      ) {
        matched.push({
          key: `ord-${o.id}`,
          group: "Orders",
          title: o.orderNumber.startsWith("#")
            ? o.orderNumber
            : `#${o.orderNumber}`,
          subtitle: `${o.customerName} · ${o.status}`,
          meta: `£${Number(o.total || 0).toFixed(2)}`,
          href: "/admin/orders",
          Icon: MdOutlineShoppingCart,
        });
      }
      if (matched.length >= 24) break;
    }

    for (const p of products) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      ) {
        matched.push({
          key: `prod-${p.id}`,
          group: "Products",
          title: p.title,
          subtitle: `${p.category} · ${p.sku}`,
          meta: `£${Number(p.price || 0).toFixed(2)}`,
          href: `/admin/products/${encodeURIComponent(p.slug || p.id)}/edit`,
          image: p.primaryImageUrl,
        });
      }
      if (matched.length >= 24) break;
    }

    for (const c of customers) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      ) {
        matched.push({
          key: `cust-${c.id}`,
          group: "Customers",
          title: c.name,
          subtitle: c.email,
          meta: c.location,
          href: "/admin/customers",
          Icon: MdOutlineGroup,
        });
      }
      if (matched.length >= 24) break;
    }

    for (const pg of QUICK_PAGES) {
      if (
        pg.title.toLowerCase().includes(q) ||
        pg.subtitle.toLowerCase().includes(q)
      ) {
        matched.push(pg);
      }
    }

    return matched;
  }, [query, orders, products, customers]);

  const safeActiveIndex =
    results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1);

  const handleNavigate = (href: string) => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(0);
    router.push(href);
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev + 1) % results.length);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
      }
    } else if (event.key === "Enter" && results[safeActiveIndex]) {
      event.preventDefault();
      handleNavigate(results[safeActiveIndex].href);
    }
  };

  return (
    <>
      {/* Compact Header Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Quick search admin (Ctrl+K)"
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[4px] border border-[#dfe4ed] bg-surface px-2.5 text-[12.5px] text-[#6d7685] transition-colors hover:border-primary/60 hover:text-[#141820] sm:px-3"
      >
        <MdSearch className="size-4 shrink-0 text-[#7a8394]" />
        <span className="hidden md:inline">Search...</span>
        <kbd className="hidden rounded-[2px] border border-[#e3e7ef] bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5c6574] sm:inline">
          ⌘K
        </kbd>
      </button>

      {/* Spotlight Search Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global admin search"
          className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]"
        >
          <div
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[4px] border border-[#e3e7ef] bg-surface shadow-[0_24px_64px_-16px_rgba(15,23,42,0.34)]">
            {/* Search Input Bar */}
            <div className="flex h-13 items-center gap-3 border-b border-[#eff2f6] px-4">
              <MdSearch className="size-5 shrink-0 text-primary" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search orders (#DSM...), products, SKUs, or customers..."
                aria-label="Search orders, products, or customers"
                className="w-full bg-transparent text-[13.5px] text-[#141820] placeholder:text-[#8c95a4] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="cursor-pointer rounded-[2px] p-1 text-[#7a8394] hover:text-[#141820]"
                >
                  <MdClose className="size-4" />
                </button>
              ) : (
                <kbd className="rounded-[2px] border border-[#e3e7ef] bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#6d7685]">
                  ESC
                </kbd>
              )}
            </div>

            {/* Results */}
            <div className="max-h-[380px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <p className="text-[13.5px] font-semibold text-[#141820]">
                    No matches for &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="mt-1 text-[12px] text-[#7a8394]">
                    Try an order number, product name, SKU, or buyer email.
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-0.5">
                  {results.map((item, idx) => {
                    const isSelected = idx === safeActiveIndex;
                    const prevGroup = idx > 0 ? results[idx - 1].group : null;
                    const showGroupHeader = item.group !== prevGroup;
                    const ItemIcon = item.Icon;

                    return (
                      <li key={item.key}>
                        {showGroupHeader && (
                          <p className="px-2.5 pt-2.5 pb-1 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#8c95a4] uppercase first:pt-1">
                            {item.group}
                          </p>
                        )}
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleNavigate(item.href)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[3px] px-2.5 py-2 text-left transition-colors ${
                            isSelected ? "bg-[#eef4fc]" : "hover:bg-background"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            {item.image ? (
                              <span className="relative size-8 shrink-0 overflow-hidden rounded-[3px] bg-[#f3f5f8]">
                                <Image
                                  src={item.image}
                                  alt=""
                                  width={64}
                                  height={64}
                                  sizes="32px"
                                  className="h-full w-full object-cover"
                                />
                              </span>
                            ) : ItemIcon ? (
                              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[3px] bg-background text-[#4a5260]">
                                <ItemIcon className="size-4" />
                              </span>
                            ) : null}

                            <span className="min-w-0">
                              <span className="block truncate text-[13px] font-semibold text-[#141820]">
                                {item.title}
                              </span>
                              <span className="block truncate text-[11.5px] text-[#6d7685]">
                                {item.subtitle}
                              </span>
                            </span>
                          </span>

                          <span className="flex shrink-0 items-center gap-2">
                            {item.meta && (
                              <span className="max-w-[140px] truncate font-mono text-[11.5px] font-semibold text-[#4a5260]">
                                {item.meta}
                              </span>
                            )}
                            {isSelected && (
                              <MdArrowForward className="size-3.5 text-primary" />
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer Hints */}
            <div className="flex items-center justify-between border-t border-[#eff2f6] bg-background/50 px-4 py-2 font-mono text-[10.5px] text-[#6d7685]">
              <span>&uarr;&darr; navigate &bull; Enter open</span>
              <span>Cmd/Ctrl + K to toggle</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
