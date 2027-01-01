"use client";

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  MdAdd,
  MdArrowDownward,
  MdArrowUpward,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdDeleteOutline,
  MdFilterAlt,
  MdFormatListBulleted,
  MdGridView,
  MdKeyboardArrowDown,
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
  MdMoreHoriz,
  MdNorthEast,
  MdOpenInNew,
  MdOutlineCategory,
  MdSearch,
  MdSouthEast,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminCategoriesDrawer } from "@/components/admin-categories-drawer";
import { AdminShell } from "@/components/admin-shell";
import {
  getCustomAdminProductsServerSnapshot,
  loadCustomAdminProducts,
  subscribeCustomAdminProducts,
  type AdminProductRow,
  type AdminProductStatus,
  type ProductsReportPeriod,
} from "@/data/admin-products";
import {
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
  type ProductCategory,
  type StandardSize,
} from "@/data/products";
import { ensureUniqueProductSlug, generateProductSlug } from "@/lib/slug";

const PAGE_SIZE_OPTIONS = [6, 10, 15, 20] as const;
const REPORT_PERIODS: readonly ProductsReportPeriod[] = [
  "Weekly",
  "Monthly",
  "Quarterly",
  "Yearly",
];

const productTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
});

const columnHelper = createColumnHelper<
  typeof productTableFeatures,
  AdminProductRow
>();

function ProductStatusBadge({ status }: { status: AdminProductStatus }) {
  const isActive = status === "Active";
  return (
    <span
      className={`inline-flex min-w-[82px] items-center justify-center rounded-[3px] px-2.5 py-1 text-[11.5px] leading-none font-semibold ${
        isActive
          ? "bg-[#dcfce7] text-[#15803d]"
          : "bg-[#fee2e2] text-[#c83232]"
      }`}
    >
      {status}
    </span>
  );
}

function buildPaginationItems(
  currentPageOneBased: number,
  totalPages: number,
): (number | "ellipsis-start" | "ellipsis-end")[] {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPageOneBased <= 3) {
    return [1, 2, 3, "ellipsis-end", totalPages];
  }

  if (currentPageOneBased >= totalPages - 2) {
    return [
      1,
      "ellipsis-start",
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    currentPageOneBased - 1,
    currentPageOneBased,
    currentPageOneBased + 1,
    "ellipsis-end",
    totalPages,
  ];
}

export function AdminProductsView() {
  const persistedCustomProducts = useSyncExternalStore(
    subscribeCustomAdminProducts,
    loadCustomAdminProducts,
    getCustomAdminProductsServerSnapshot,
  );
  const [baseProducts, setProducts] = useState<AdminProductRow[]>([]);
  const [d1Products, setD1Products] = useState<AdminProductRow[]>([]);
  const [removedCustomUids, setRemovedCustomUids] = useState<string[]>([]);
  const [liveRevenue, setLiveRevenue] = useState(0);
  const [liveTransactions, setLiveTransactions] = useState(0);
  const [liveCustomers, setLiveCustomers] = useState(0);
  const [pendingProductConfirm, setPendingProductConfirm] = useState<
    | {
        kind: "status";
        product: AdminProductRow;
        nextStatus: "Active" | "Non Active";
      }
    | { kind: "delete"; product: AdminProductRow }
    | null
  >(null);
  const [isProductConfirmBusy, setIsProductConfirmBusy] = useState(false);
  const [isCategoriesDrawerOpen, setIsCategoriesDrawerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetch("/api/orders", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/customers", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([ordPayload, custPayload]) => {
      if (cancelled) return;
      const ordData = ordPayload as {
        orders?: Array<{
          total?: number;
          paymentStatus?: string;
          customerEmail?: string;
        }>;
      } | null;
      const paidOrders = Array.isArray(ordData?.orders)
        ? ordData.orders.filter((o) => o.paymentStatus === "Paid")
        : [];
      setLiveTransactions(paidOrders.length);
      setLiveRevenue(
        paidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0),
      );

      const custData = custPayload as {
        customers?: Array<{ email?: string }>;
      } | null;
      const emails = new Set<string>();
      for (const c of custData?.customers ?? []) {
        if (c.email) emails.add(c.email.trim().toLowerCase());
      }
      for (const o of paidOrders) {
        if (o.customerEmail) emails.add(o.customerEmail.trim().toLowerCase());
      }
      setLiveCustomers(emails.size);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/products")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            available?: boolean;
            products?: Array<{
              id: string;
              slug: string;
              sku: string;
              title: string;
              category: string;
              price: number;
              stock: number;
              sizesJson: string;
              status: string;
              primaryImageUrl: string;
              updatedAt: string;
            }>;
          } | null,
        ) => {
          if (cancelled || !payload?.available || !Array.isArray(payload.products)) {
            return;
          }
          const mapped: AdminProductRow[] = payload.products.map((row) => {
            let parsedSizes: StandardSize[] = ["M", "L", "XL"];
            try {
              const rawSizes = JSON.parse(row.sizesJson) as unknown;
              if (Array.isArray(rawSizes) && rawSizes.length > 0) {
                const filtered = (rawSizes as string[]).filter(
                  (s): s is StandardSize =>
                    STANDARD_SIZES.includes(s as StandardSize),
                );
                if (filtered.length > 0) parsedSizes = filtered;
              }
            } catch {
              // Keep default standard sizes
            }
            const cleanTitle = row.title || "Handwoven Smock";
            const slug = row.slug || generateProductSlug(cleanTitle);
            return {
              uid: row.id,
              productId: row.sku,
              slug,
              storefrontId: slug,
              name: cleanTitle,
              category: (PRODUCT_CATEGORIES.includes(
                row.category as ProductCategory,
              )
                ? row.category
                : "Men's Smocks") as ProductCategory,
              price: Number(row.price),
              stock: row.stock,
              sizes: parsedSizes,
              status:
                row.status === "Non Active" ? "Non Active" : "Active",
              image: row.primaryImageUrl,
              updatedAt: row.updatedAt,
            };
          });
          setD1Products(mapped);
        },
      )
      .catch(() => {
        // Ignore when running outside workerd
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const products = useMemo(() => {
    const activeD1 = d1Products.filter(
      (item) => !removedCustomUids.includes(item.uid),
    );
    const activeCustom = persistedCustomProducts.filter(
      (item) => !removedCustomUids.includes(item.uid),
    );

    // Map overrides by uid so edited catalog products update cleanly in-place
    const overrideByUid = new Map<string, AdminProductRow>();
    for (const customRow of activeCustom) {
      overrideByUid.set(customRow.uid, customRow);
    }
    for (const d1Row of activeD1) {
      overrideByUid.set(d1Row.uid, d1Row);
    }

    const baseUids = new Set(baseProducts.map((item) => item.uid));
    const updatedBase = baseProducts.map(
      (item) => overrideByUid.get(item.uid) ?? item,
    );

    // Prepend brand-new products (not overrides of baseProducts) without duplicates
    const prependedNew: AdminProductRow[] = [];
    const seenNewUids = new Set<string>();
    for (const row of [...activeD1, ...activeCustom]) {
      if (!baseUids.has(row.uid) && !seenNewUids.has(row.uid)) {
        seenNewUids.add(row.uid);
        prependedNew.push(row);
      }
    }

    return [...prependedNew, ...updatedBase];
  }, [d1Products, persistedCustomProducts, removedCustomUids, baseProducts]);
  const [period, setPeriod] = useState<ProductsReportPeriod>("Monthly");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | AdminProductStatus>(
    "All",
  );
  const [categoryFilter, setCategoryFilter] = useState<
    "All" | ProductCategory
  >("All");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  // Controlled TanStack Table v9 sorting & pagination state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 6,
  });

  // Popovers & menus
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{
    item: AdminProductRow;
    index: number;
  } | null>(null);

  // Quick-inspect modal
  const [inspectedProduct, setInspectedProduct] =
    useState<AdminProductRow | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu && !inspectedProduct) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        openMenu &&
        containerRef.current &&
        !(event.target as HTMLElement).closest("[data-products-popover]")
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (inspectedProduct) {
          setInspectedProduct(null);
        } else {
          setOpenMenu(null);
        }
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu, inspectedProduct]);

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }
      if (
        query &&
        !item.name.toLowerCase().includes(query) &&
        !item.productId.toLowerCase().includes(query) &&
        !item.slug.toLowerCase().includes(query) &&
        !item.category.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [products, searchQuery, statusFilter, categoryFilter]);

  const requestToggleStatus = useCallback(
    (uid: string) => {
      const target = products.find((item) => item.uid === uid);
      if (!target) return;
      const nextStatus: "Active" | "Non Active" =
        target.status === "Active" ? "Non Active" : "Active";
      setOpenMenu(null);
      setPendingProductConfirm({
        kind: "status",
        product: target,
        nextStatus,
      });
    },
    [products],
  );

  const requestDeleteProduct = useCallback(
    (uid: string) => {
      const target = products.find((item) => item.uid === uid);
      if (!target) return;
      setOpenMenu(null);
      setPendingProductConfirm({ kind: "delete", product: target });
    },
    [products],
  );

  const handleConfirmProductAction = useCallback(async () => {
    if (!pendingProductConfirm) return;
    setIsProductConfirmBusy(true);

    try {
      if (pendingProductConfirm.kind === "status") {
        const { product, nextStatus } = pendingProductConfirm;
        setD1Products((prev) =>
          prev.map((item) =>
            item.uid === product.uid || item.slug === product.slug
              ? { ...item, status: nextStatus }
              : item,
          ),
        );
        setProducts((prev) =>
          prev.map((item) =>
            item.uid === product.uid || item.slug === product.slug
              ? { ...item, status: nextStatus }
              : item,
          ),
        );
        await fetch(
          `/api/products/${encodeURIComponent(product.slug || product.uid)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: nextStatus }),
          },
        );
      } else {
        const { product } = pendingProductConfirm;
        setD1Products((prev) =>
          prev.filter(
            (item) => item.uid !== product.uid && item.slug !== product.slug,
          ),
        );
        setProducts((prev) =>
          prev.filter(
            (item) => item.uid !== product.uid && item.slug !== product.slug,
          ),
        );
        if (persistedCustomProducts.some((c) => c.uid === product.uid)) {
          setRemovedCustomUids((prev) => [...prev, product.uid]);
        }
        setInspectedProduct((prev) =>
          prev?.uid === product.uid ? null : prev,
        );
        await fetch(
          `/api/products/${encodeURIComponent(product.slug || product.uid)}`,
          { method: "DELETE" },
        );
      }
    } finally {
      setIsProductConfirmBusy(false);
      setPendingProductConfirm(null);
    }
  }, [pendingProductConfirm, persistedCustomProducts]);

  const handleToggleStatus = requestToggleStatus;
  const handleDeleteProduct = requestDeleteProduct;

  const handleDuplicateProduct = useCallback((row: AdminProductRow) => {
    setProducts((prev) => {
      const nextNum = prev.length + 1;
      const padded = String(nextNum).padStart(3, "0");
      const nextName = `${row.name} (Copy)`;
      const copySlug = ensureUniqueProductSlug(
        nextName,
        prev.map((p) => p.slug),
      );
      const copy: AdminProductRow = {
        ...row,
        uid: `adm-prod-copy-${nextNum}-${row.uid}`,
        productId: `PDT-10022026-${padded}`,
        slug: copySlug,
        name: nextName,
        updatedAt: "Dec 20, 2026",
      };
      return [copy, ...prev];
    });
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    setOpenMenu(null);
  }, []);

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    if (removedCustomUids.includes(lastDeleted.item.uid)) {
      setRemovedCustomUids((prev) =>
        prev.filter((id) => id !== lastDeleted.item.uid),
      );
      setLastDeleted(null);
      return;
    }
    setProducts((prev) => {
      if (prev.some((p) => p.uid === lastDeleted.item.uid)) return prev;
      const next = [...prev];
      const insertAt = Math.min(lastDeleted.index, next.length);
      next.splice(insertAt, 0, lastDeleted.item);
      return next;
    });
    setLastDeleted(null);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("productId", {
          header: "Product ID",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="font-mono text-[12.5px] font-medium text-[#343b46] tabular-nums">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("name", {
          header: "Name Product",
          sortFn: "alphanumeric",
          cell: (info) => {
            const row = info.row.original;
            return (
              <div className="flex items-center gap-3.5">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-[3px] border border-[#e5e9f0] bg-surface">
                  <Image
                    src={row.image}
                    alt={row.name}
                    width={88}
                    height={88}
                    sizes="44px"
                    unoptimized={
                      row.image.startsWith("blob:") ||
                      row.image.startsWith("/api/media/")
                    }
                    className="h-full w-full object-cover object-center"
                  />
                </span>
                <div className="flex flex-col">
                  <span className="line-clamp-1 max-w-[210px] text-[13px] leading-snug font-semibold text-[#141820]">
                    {row.name}
                  </span>
                  <span className="line-clamp-1 max-w-[210px] font-mono text-[11px] text-[#7a8394]">
                    /{row.slug}
                  </span>
                </div>
              </div>
            );
          },
        }),
        columnHelper.accessor("category", {
          header: "Category",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="text-[12.5px] font-medium text-[#4a5260]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("price", {
          header: "Price",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
              £{info.getValue().toFixed(2)}
            </span>
          ),
        }),
        columnHelper.accessor("status", {
          header: "Status",
          sortFn: "alphanumeric",
          cell: (info) => <ProductStatusBadge status={info.getValue()} />,
        }),
        columnHelper.display({
          id: "actions",
          header: "Action",
          cell: (info) => {
            const row = info.row.original;
            const rowMenuKey = `row-${row.uid}`;
            const isMenuOpen = openMenu === rowMenuKey;

            return (
              <div className="flex items-center gap-1.5">
                {/* 1. Quick-Inspect Chevron Button */}
                <button
                  type="button"
                  onClick={() => setInspectedProduct(row)}
                  aria-label={`Inspect ${row.name}`}
                  title="Inspect product details"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#2b313b] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                >
                  <MdChevronRight className="size-4" />
                </button>

                {/* 2. Row More Menu (...) */}
                <div data-products-popover className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    aria-label={`More actions for ${row.name}`}
                    onClick={() =>
                      setOpenMenu((prev) =>
                        prev === rowMenuKey ? null : rowMenuKey,
                      )
                    }
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] text-[#2b313b] transition-colors duration-150 hover:bg-surface hover:text-primary"
                  >
                    <MdMoreHoriz className="size-4.5" />
                  </button>

                  {isMenuOpen && (
                    <div
                      role="menu"
                      className="absolute top-full right-0 z-30 mt-1 w-44 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.18)]"
                    >
                      <Link
                        href={`/admin/products/${encodeURIComponent(row.slug || row.uid)}/edit`}
                        role="menuitem"
                        onClick={() => setOpenMenu(null)}
                        className="flex w-full items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        Edit Product
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleToggleStatus(row.uid)}
                        className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        {row.status === "Active"
                          ? "Set Non Active"
                          : "Set Active"}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleDuplicateProduct(row)}
                        className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                      >
                        Duplicate SKU
                      </button>
                      <Link
                        href={`/shop/${row.slug || row.storefrontId}`}
                        role="menuitem"
                        className="mt-0.5 flex w-full items-center justify-between border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-primary"
                      >
                        <span>Storefront Page</span>
                        <MdOpenInNew className="size-3.5" />
                      </Link>
                    </div>
                  )}
                </div>

                {/* 3. Delete Button */}
                <button
                  type="button"
                  onClick={() => handleDeleteProduct(row.uid)}
                  aria-label={`Delete ${row.name}`}
                  title="Delete product"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] bg-[#fde4e4] text-[#d9383a] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#d9383a] [@media(hover:hover)_and_(pointer:fine)]:hover:text-white"
                >
                  <MdDeleteOutline className="size-4" />
                </button>
              </div>
            );
          },
        }),
      ]),
    [
      openMenu,
      handleToggleStatus,
      handleDuplicateProduct,
      handleDeleteProduct,
    ],
  );

  // Clamp pageIndex during render whenever filters or deletions shrink total pages
  const totalRows = filteredData.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pagination.pageSize));
  const safePageIndex = Math.min(pagination.pageIndex, pageCount - 1);

  const effectivePagination = useMemo<PaginationState>(
    () =>
      pagination.pageIndex === safePageIndex
        ? pagination
        : { pageIndex: safePageIndex, pageSize: pagination.pageSize },
    [pagination, safePageIndex],
  );

  const table = useTable({
    features: productTableFeatures,
    columns,
    data: filteredData,
    state: {
      sorting,
      pagination: effectivePagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: (updater) => {
      setPagination((prev) => {
        const base =
          prev.pageIndex === safePageIndex
            ? prev
            : { pageIndex: safePageIndex, pageSize: prev.pageSize };
        return typeof updater === "function" ? updater(base) : updater;
      });
    },
    autoResetPageIndex: false,
  });

  const currentRows = table.getRowModel().rows;
  const startEntry =
    totalRows === 0 ? 0 : safePageIndex * pagination.pageSize + 1;
  const endEntry = Math.min(
    (safePageIndex + 1) * pagination.pageSize,
    totalRows,
  );
  const paginationItems = buildPaginationItems(safePageIndex + 1, pageCount);

  const activeFilterCount =
    (statusFilter !== "All" ? 1 : 0) + (categoryFilter !== "All" ? 1 : 0);

  const kpiCards = [
    {
      id: "kpi-revenue",
      title: "Total Revenue",
      value: `£${liveRevenue.toLocaleString("en-GB", {
        minimumFractionDigits: liveRevenue > 0 ? 2 : 0,
        maximumFractionDigits: 2,
      })}`,
      trend: "Live",
      positive: true,
    },
    {
      id: "kpi-customer",
      title: "Total Customer",
      value: liveCustomers.toLocaleString("en-GB"),
      trend: "Live",
      positive: true,
    },
    {
      id: "kpi-transaction",
      title: "Total Transaction",
      value: liveTransactions.toLocaleString("en-GB"),
      trend: "Live",
      positive: true,
    },
    {
      id: "kpi-product",
      title: "Total Product",
      value: products.length.toLocaleString("en-GB"),
      trend: `${products.filter((p) => p.status === "Active").length} active`,
      positive: true,
    },
  ] as const;

  return (
    <AdminShell activeSection="Products">
      <div ref={containerRef} className="flex flex-col gap-5">
        {/* TOP ROW: 4 KPI Summary Cards */}
        <section
          aria-label="Product performance metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {kpiCards.map((card) => {
            const kpiMenuId = `kpi-${card.id}`;
            const isKpiMenuOpen = openMenu === kpiMenuId;

            return (
              <div
                key={card.id}
                className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-surface p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#141820]">
                    {card.title}
                  </span>

                  <div data-products-popover className="relative">
                    <button
                      type="button"
                      aria-label={`${card.title} options`}
                      aria-expanded={isKpiMenuOpen}
                      onClick={() =>
                        setOpenMenu((prev) =>
                          prev === kpiMenuId ? null : kpiMenuId,
                        )
                      }
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] text-[#9aa3b2] transition-colors duration-150 hover:bg-background hover:text-[#141820]"
                    >
                      <MdMoreHoriz className="size-5" />
                    </button>

                    {isKpiMenuOpen && (
                      <div
                        role="menu"
                        className="absolute top-full right-0 z-30 mt-1 w-40 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
                      >
                        {REPORT_PERIODS.map((p) => (
                          <button
                            key={p}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setPeriod(p);
                              setOpenMenu(null);
                            }}
                            className={`flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                              period === p
                                ? "bg-primary/8 font-semibold text-primary"
                                : "text-foreground hover:bg-background"
                            }`}
                          >
                            <span>{p} view</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-[26px] leading-none font-bold tracking-[-0.025em] text-[#141820] tabular-nums sm:text-[28px]">
                    {card.value}
                  </span>

                  <div className="flex flex-col items-start">
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono text-[12px] leading-none font-semibold tabular-nums ${
                        card.positive ? "text-[#188656]" : "text-[#d9483b]"
                      }`}
                    >
                      {card.positive ? (
                        <MdNorthEast className="size-3.5" />
                      ) : (
                        <MdSouthEast className="size-3.5" />
                      )}
                      <span>{card.trend}</span>
                    </span>
                    <span className="mt-1 text-[11px] font-medium text-[#6e7785]">
                      from live database
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* MAIN LIST PRODUCT CONTAINER */}
        <section
          aria-label="List Product"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5 sm:p-6"
        >
          {/* Undo Delete Banner */}
          {lastDeleted && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-[12.5px]">
              <span className="text-[#141820]">
                Removed{" "}
                <strong className="font-semibold">
                  {lastDeleted.item.name}
                </strong>{" "}
                ({lastDeleted.item.productId}) from catalog list.
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleUndoDelete}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => setLastDeleted(null)}
                  aria-label="Dismiss notice"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <MdClose className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* Header Row 1: Title + Monthly Selector + Add New Product */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[21px]">
              List Product
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Period Dropdown ("Monthly") */}
              <div data-products-popover className="relative">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={openMenu === "period"}
                  onClick={() =>
                    setOpenMenu((prev) => (prev === "period" ? null : "period"))
                  }
                  className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-[3px] border border-[#e2e6ee] bg-[#f4f6f9] px-3.5 text-[12.5px] font-semibold text-[#141820] transition-colors duration-150 hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <span>{period}</span>
                  <span className="inline-flex size-4.5 items-center justify-center rounded-[2px] bg-[#141820] text-white">
                    <MdKeyboardArrowDown
                      className={`size-3.5 transition-transform duration-150 ${
                        openMenu === "period" ? "rotate-180" : ""
                      }`}
                    />
                  </span>
                </button>

                {openMenu === "period" && (
                  <ul
                    role="listbox"
                    aria-label="Reporting period"
                    className="absolute top-full right-0 z-30 mt-1.5 min-w-[136px] origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
                  >
                    {REPORT_PERIODS.map((opt) => (
                      <li key={opt}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={period === opt}
                          onClick={() => {
                            setPeriod(opt);
                            setOpenMenu(null);
                          }}
                          className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                            period === opt
                              ? "bg-primary/8 font-semibold text-primary"
                              : "text-foreground hover:bg-background"
                          }`}
                        >
                          {opt}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Manage Categories Drawer Trigger */}
              <button
                type="button"
                onClick={() => setIsCategoriesDrawerOpen(true)}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary"
              >
                <MdOutlineCategory className="size-4 text-[#5c6574]" />
                <span>Categories</span>
              </button>

              {/* Primary CTA: Add New Product + -> navigates to /admin/products/new */}
              <Link
                href="/admin/products/new"
                className="inline-flex h-10 items-center gap-2.5 rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
              >
                <span>Add New Product</span>
                <span className="inline-flex size-4.5 items-center justify-center rounded-[2px] bg-white/20 text-white">
                  <MdAdd className="size-3.5" />
                </span>
              </Link>
            </div>
          </div>

          {/* Header Row 2: Count + Show Entries + Search + Grid/List + Filter */}
          <div className="mt-5 flex flex-col justify-between gap-3.5 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="font-mono text-[13.5px] font-semibold text-[#141820] tabular-nums">
                {totalRows.toLocaleString()}{" "}
                <span className="font-sans font-semibold">
                  {totalRows === 1 ? "Product" : "Products"}
                </span>
              </p>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("All");
                    setCategoryFilter("All");
                  }}
                  className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] bg-primary/10 px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/15"
                >
                  <span>Clear filters ({activeFilterCount})</span>
                  <MdClose className="size-3" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Show [6] Entries */}
              <div className="flex items-center gap-2 text-[12.5px] font-medium text-[#5c6574]">
                <span>Show</span>
                <div data-products-popover className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={openMenu === "pageSize"}
                    onClick={() =>
                      setOpenMenu((prev) =>
                        prev === "pageSize" ? null : "pageSize",
                      )
                    }
                    className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[3px] border border-[#e2e6ee] bg-[#f4f6f9] px-2.5 font-mono text-[12.5px] font-semibold text-[#141820] transition-colors hover:border-primary/50"
                  >
                    <span>{pagination.pageSize}</span>
                    <span className="inline-flex size-4 items-center justify-center rounded-[2px] bg-[#141820] text-white">
                      <MdKeyboardArrowDown className="size-3.5" />
                    </span>
                  </button>

                  {openMenu === "pageSize" && (
                    <ul
                      role="listbox"
                      aria-label="Entries per page"
                      className="absolute top-full left-0 z-30 mt-1 min-w-[76px] rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <li key={size}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={pagination.pageSize === size}
                            onClick={() => {
                              table.setPagination({
                                pageIndex: 0,
                                pageSize: size,
                              });
                              setOpenMenu(null);
                            }}
                            className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1 font-mono text-[12px] transition-colors ${
                              pagination.pageSize === size
                                ? "bg-primary/8 font-semibold text-primary"
                                : "text-foreground hover:bg-background"
                            }`}
                          >
                            {size}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <span>Entries</span>
              </div>

              {/* Search by Name Product */}
              <div className="group flex h-9 w-full items-center gap-2 rounded-[3px] border border-[#e2e6ee] bg-[#f4f6f9] px-3 transition-colors focus-within:border-primary focus-within:bg-surface sm:w-[235px]">
                <MdSearch className="size-4.5 shrink-0 text-[#525b68] group-focus-within:text-primary" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  placeholder="Search by Name Product"
                  aria-label="Search by Name Product"
                  className="w-full bg-transparent text-[12.5px] font-medium text-[#141820] placeholder:text-[#8b94a3] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center text-muted-foreground hover:text-primary"
                  >
                    <MdClose className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Grid / List View Switcher */}
              <div
                role="group"
                aria-label="Display layout"
                className="inline-flex h-9 items-center gap-0.5 rounded-[3px] border border-[#e2e6ee] bg-[#f4f6f9] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  aria-label="Grid view"
                  className={`inline-flex size-7.5 cursor-pointer items-center justify-center rounded-[2px] transition-colors duration-150 ${
                    viewMode === "grid"
                      ? "bg-surface text-primary shadow-2xs"
                      : "text-[#5c6574] hover:text-[#141820]"
                  }`}
                >
                  <MdGridView className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  aria-label="List view"
                  className={`inline-flex size-7.5 cursor-pointer items-center justify-center rounded-[2px] transition-colors duration-150 ${
                    viewMode === "list"
                      ? "bg-surface text-primary shadow-2xs"
                      : "text-[#5c6574] hover:text-[#141820]"
                  }`}
                >
                  <MdFormatListBulleted className="size-4.5" />
                </button>
              </div>

              {/* Filter Popover Button */}
              <div data-products-popover className="relative">
                <button
                  type="button"
                  aria-label="Filter products"
                  aria-expanded={openMenu === "filter"}
                  onClick={() =>
                    setOpenMenu((prev) => (prev === "filter" ? null : "filter"))
                  }
                  className={`relative inline-flex size-9 cursor-pointer items-center justify-center rounded-[3px] border transition-colors duration-150 ${
                    activeFilterCount > 0 || openMenu === "filter"
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-[#e2e6ee] bg-[#f4f6f9] text-[#5c6574] hover:border-primary/50 hover:text-[#141820]"
                  }`}
                >
                  <MdFilterAlt className="size-4.5" />
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex size-4 items-center justify-center rounded-[2px] bg-primary font-mono text-[10px] font-bold text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {openMenu === "filter" && (
                  <div className="absolute top-full right-0 z-30 mt-1.5 w-68 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-4 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.18)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#141820]">
                        Filter Products
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusFilter("All");
                            setCategoryFilter("All");
                          }}
                          className="cursor-pointer text-[11.5px] font-semibold text-primary hover:underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    {/* Status Filter */}
                    <div className="mt-3">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Status
                      </p>
                      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                        {(["All", "Active", "Non Active"] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                setStatusFilter(st);
                                setPagination((prev) => ({
                                  ...prev,
                                  pageIndex: 0,
                                }));
                              }}
                              className={`h-7.5 cursor-pointer rounded-[3px] px-2 text-[11.5px] font-semibold transition-colors ${
                                statusFilter === st
                                  ? "bg-primary text-primary-foreground"
                                  : "border border-[#e2e6ee] bg-background text-[#3d4750] hover:border-primary/50"
                              }`}
                            >
                              {st}
                            </button>
                          ),
                        )}
                      </div>
                    </div>

                    {/* Category Filter */}
                    <div className="mt-3.5">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Category
                      </p>
                      <div className="mt-1.5 flex max-h-44 flex-col gap-1 overflow-y-auto pr-1">
                        {(["All", ...PRODUCT_CATEGORIES] as const).map(
                          (cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => {
                                setCategoryFilter(cat);
                                setPagination((prev) => ({
                                  ...prev,
                                  pageIndex: 0,
                                }));
                              }}
                              className={`flex cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                                categoryFilter === cat
                                  ? "bg-primary/8 font-semibold text-primary"
                                  : "text-[#3d4750] hover:bg-background"
                              }`}
                            >
                              <span>
                                {cat === "All" ? "All Categories" : cat}
                              </span>
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* DATA VIEW: LIST TABLE OR GRID */}
          {totalRows === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#dfe4ed] bg-background/60 py-14 text-center">
              <p className="text-[14px] font-semibold text-[#141820]">
                No matching products found
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Try clearing your search query or adjusting the active category
                and status filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("All");
                  setCategoryFilter("All");
                }}
                className="mt-4 inline-flex h-8.5 cursor-pointer items-center rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                Reset all filters
              </button>
            </div>
          ) : viewMode === "list" ? (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[820px] border-separate border-spacing-y-1.5 text-left">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        const sortedState = header.column.getIsSorted();

                        return (
                          <th
                            key={header.id}
                            className="px-4 pb-2 text-[12.5px] font-semibold text-[#3d4750]"
                          >
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="group inline-flex cursor-pointer items-center gap-1 text-left font-semibold text-[#3d4750] transition-colors hover:text-primary"
                              >
                                <table.FlexRender header={header} />
                                {sortedState === "asc" ? (
                                  <MdArrowUpward className="size-3.5 text-primary" />
                                ) : sortedState === "desc" ? (
                                  <MdArrowDownward className="size-3.5 text-primary" />
                                ) : (
                                  <MdUnfoldMore className="size-3.5 text-[#a2abb8] opacity-0 transition-opacity group-hover:opacity-100" />
                                )}
                              </button>
                            ) : (
                              <table.FlexRender header={header} />
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>

                <tbody>
                  {currentRows.map((row, rowIndex) => {
                    const isShaded = rowIndex % 2 === 0;
                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors duration-150 ${
                          isShaded
                            ? "bg-[#f3f5f8] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#eceff4]"
                            : "bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f8f9fb]"
                        }`}
                      >
                        {row.getAllCells().map((cell) => (
                          <td
                            key={cell.id}
                            className="px-4 py-3 align-middle first:rounded-l-[3px] last:rounded-r-[3px]"
                          >
                            <table.FlexRender cell={cell} />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* Optional Grid View Mode toggled by the Grid switcher icon */
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentRows.map((row) => {
                const item = row.original;
                return (
                  <div
                    key={item.uid}
                    className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-[#f8f9fb] p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="relative size-14 shrink-0 overflow-hidden rounded-[3px] border border-[#e5e9f0] bg-surface">
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={112}
                            height={112}
                            sizes="56px"
                            className="h-full w-full object-cover object-center"
                          />
                        </span>
                        <div>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {item.productId}
                          </p>
                          <h3 className="mt-0.5 line-clamp-1 text-[13.5px] font-semibold text-[#141820]">
                            {item.name}
                          </h3>
                          <p className="text-[12px] text-[#5c6574]">
                            {item.category}
                          </p>
                        </div>
                      </div>
                      <ProductStatusBadge status={item.status} />
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#e6eaf0] pt-3">
                      <span className="font-mono text-[14px] font-bold text-[#141820] tabular-nums">
                        £{item.price.toFixed(2)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInspectedProduct(item)}
                          aria-label={`Inspect ${item.name}`}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary hover:text-primary"
                        >
                          <MdChevronRight className="size-4" />
                        </button>
                        <Link
                          href={`/admin/products/${encodeURIComponent(item.slug || item.uid)}/edit`}
                          aria-label={`Edit ${item.name}`}
                          className="inline-flex h-7 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[11.5px] font-medium text-[#2b313b] hover:border-primary hover:text-primary"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(item.uid)}
                          aria-label={`Delete ${item.name}`}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[3px] bg-[#fde4e4] text-[#d9383a] hover:bg-[#d9383a] hover:text-white"
                        >
                          <MdDeleteOutline className="size-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer: Showing X to Y of Z entries + Pagination Controls */}
          <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-[#eff2f6] pt-4 sm:flex-row">
            <p className="text-[12.5px] font-medium text-[#5c6574]">
              Showing{" "}
              <span className="font-mono font-semibold text-[#141820] tabular-nums">
                {startEntry}
              </span>{" "}
              to{" "}
              <span className="font-mono font-semibold text-[#141820] tabular-nums">
                {endEntry}
              </span>{" "}
              of{" "}
              <span className="font-mono font-semibold text-[#141820] tabular-nums">
                {totalRows}
              </span>{" "}
              entries
            </p>

            <nav
              aria-label="Product table pagination"
              className="flex flex-wrap items-center gap-1.5"
            >
              {/* First Page («) */}
              <button
                type="button"
                onClick={() => table.firstPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="First page"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e4e8f0] bg-[#f4f6f9] text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MdKeyboardDoubleArrowLeft className="size-4" />
              </button>

              {/* Previous Page (<) */}
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Previous page"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e4e8f0] bg-[#f4f6f9] text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MdChevronLeft className="size-4" />
              </button>

              {/* Numbered Pages + Ellipsis */}
              {paginationItems.map((pg) => {
                if (pg === "ellipsis-start" || pg === "ellipsis-end") {
                  return (
                    <span
                      key={pg}
                      className="inline-flex size-8 items-center justify-center rounded-[3px] border border-[#e4e8f0] bg-[#f4f6f9] font-mono text-[12px] text-[#6e7785]"
                    >
                      ...
                    </span>
                  );
                }

                const isCurrent = pg === safePageIndex + 1;
                return (
                  <button
                    key={pg}
                    type="button"
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => table.setPageIndex(pg - 1)}
                    className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] font-mono text-[12.5px] font-semibold tabular-nums transition-colors duration-150 ${
                      isCurrent
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "border border-[#e4e8f0] bg-[#f4f6f9] text-[#2b313b] hover:border-primary hover:text-primary"
                    }`}
                  >
                    {pg}
                  </button>
                );
              })}

              {/* Next Page (>) */}
              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Next page"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e4e8f0] bg-[#f4f6f9] text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MdChevronRight className="size-4" />
              </button>

              {/* Last Page (») */}
              <button
                type="button"
                onClick={() => table.lastPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Last page"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e4e8f0] bg-[#f4f6f9] text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
              >
                <MdKeyboardDoubleArrowRight className="size-4" />
              </button>
            </nav>
          </div>
        </section>
      </div>

      {/* QUICK-INSPECT PRODUCT MODAL */}
      {inspectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Product details for ${inspectedProduct.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setInspectedProduct(null)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-md rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11.5px] font-semibold text-primary">
                  {inspectedProduct.productId}
                </p>
                <h3 className="mt-0.5 text-[18px] font-semibold text-[#141820]">
                  {inspectedProduct.name}
                </h3>
                <p className="mt-0.5 font-mono text-[11.5px] text-[#7a8394]">
                  /shop/{inspectedProduct.slug}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedProduct(null)}
                aria-label="Close details"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <MdClose className="size-5" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-[3px] border border-[#eff2f6] bg-background p-3.5">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-[3px] border border-[#e5e9f0] bg-surface">
                <Image
                  src={inspectedProduct.image}
                  alt={inspectedProduct.name}
                  width={160}
                  height={160}
                  sizes="80px"
                  className="h-full w-full object-cover object-center"
                />
              </span>
              <div className="flex flex-col gap-1.5">
                <span className="text-[12.5px] font-medium text-[#4a5260]">
                  {inspectedProduct.category}
                </span>
                <span className="font-mono text-[19px] font-bold text-[#141820] tabular-nums">
                  £{inspectedProduct.price.toFixed(2)}
                </span>
                <div>
                  <ProductStatusBadge status={inspectedProduct.status} />
                </div>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Atelier Stock
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#141820]">
                  {inspectedProduct.stock} units
                </dd>
              </div>
              <div className="rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Last Updated
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-[#141820]">
                  {inspectedProduct.updatedAt}
                </dd>
              </div>
              <div className="col-span-2 rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Available Standard Sizes
                </dt>
                <dd className="mt-1.5 flex flex-wrap gap-1.5">
                  {inspectedProduct.sizes.map((sz) => (
                    <span
                      key={sz}
                      className="inline-flex h-6 min-w-7 items-center justify-center rounded-[2px] border border-[#dfe4ed] bg-background px-1.5 font-mono text-[11px] font-semibold text-[#141820]"
                    >
                      {sz}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <Link
                href={`/shop/${inspectedProduct.slug || inspectedProduct.storefrontId}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#2b313b] transition-colors hover:border-primary hover:text-primary"
              >
                <span>Storefront</span>
                <MdOpenInNew className="size-3.5" />
              </Link>
              <Link
                href={`/admin/products/${encodeURIComponent(inspectedProduct.slug || inspectedProduct.uid)}/edit`}
                onClick={() => setInspectedProduct(null)}
                className="inline-flex h-9 items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
              >
                Edit Product
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Modal (Delete Product / Status Change — Zero shadcn) */}
      {pendingProductConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-confirm-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            onClick={() => {
              if (!isProductConfirmBusy) setPendingProductConfirm(null);
            }}
            className="fixed inset-0 bg-[#141820]/45 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-[440px] rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-[0_24px_60px_-14px_rgba(15,23,42,0.32)]">
            <h2
              id="product-confirm-modal-title"
              className="font-serif text-[24px] leading-tight text-[#141820]"
            >
              {pendingProductConfirm.kind === "delete"
                ? "Delete this product?"
                : "Update product status?"}
            </h2>

            {pendingProductConfirm.kind === "delete" ? (
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c6574]">
                You are about to permanently delete{" "}
                <strong className="text-[#141820]">
                  {pendingProductConfirm.product.name}
                </strong>{" "}
                ({pendingProductConfirm.product.productId}). This action cannot
                be undone.
              </p>
            ) : (
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c6574]">
                Change{" "}
                <strong className="text-[#141820]">
                  {pendingProductConfirm.product.name}
                </strong>{" "}
                from{" "}
                <strong className="text-[#141820]">
                  {pendingProductConfirm.product.status}
                </strong>{" "}
                to{" "}
                <strong className="text-primary">
                  {pendingProductConfirm.nextStatus}
                </strong>
                ?
              </p>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                disabled={isProductConfirmBusy}
                onClick={() => setPendingProductConfirm(null)}
                className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] transition-colors hover:border-[#141820] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProductConfirmBusy}
                onClick={() => void handleConfirmProductAction()}
                className={`inline-flex h-9.5 cursor-pointer items-center rounded-[3px] px-4 text-[12.5px] font-semibold text-white transition-colors disabled:opacity-60 ${
                  pendingProductConfirm.kind === "delete"
                    ? "bg-[#c83232] hover:bg-[#a92626]"
                    : "bg-primary hover:bg-[#054aa3]"
                }`}
              >
                {isProductConfirmBusy
                  ? "Saving..."
                  : pendingProductConfirm.kind === "delete"
                    ? "Delete Product"
                    : "Confirm Update"}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminCategoriesDrawer
        open={isCategoriesDrawerOpen}
        onClose={() => setIsCategoriesDrawerOpen(false)}
      />
    </AdminShell>
  );
}
