"use client";

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type PaginationState,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MdAdd,
  MdArrowDownward,
  MdArrowDropDown,
  MdArrowUpward,
  MdCheck,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdMoreHoriz,
  MdOutlineFileDownload,
  MdOutlineFilterAlt,
  MdRemove,
  MdSearch,
  MdSwapVert,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import {
  CUSTOMER_AVATAR_POOL,
  type AdminCustomerRow,
  type CustomerRegionSegment,
} from "@/data/admin-customers";

type OrderTierFilter = "all" | "1-10" | "11-25" | "26+";
type MinSpendFilter = 0 | 2500 | 10000 | 25000;

const customerTableFeatures = tableFeatures({
  rowSelectionFeature,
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
  typeof customerTableFeatures,
  AdminCustomerRow
>();

function formatGbp(amount: number): string {
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildCustomerPagination(
  currentOneBased: number,
  totalPages: number,
): (number | "ellipsis-start" | "ellipsis-end")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  // Matches reference bar: < 1 2 3 4 5 6 ... 24 >
  if (currentOneBased <= 4) {
    return [1, 2, 3, 4, 5, 6, "ellipsis-end", totalPages];
  }

  if (currentOneBased >= totalPages - 3) {
    return [
      1,
      "ellipsis-start",
      totalPages - 5,
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-start",
    currentOneBased - 1,
    currentOneBased,
    currentOneBased + 1,
    "ellipsis-end",
    totalPages,
  ];
}

interface CustomerCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  ariaLabel: string;
  onChange: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

function CustomerCheckbox({
  checked,
  indeterminate = false,
  ariaLabel,
  onChange,
}: CustomerCheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-[#cfd6e2] bg-surface hover:border-primary/70"
      }`}
    >
      {indeterminate && !checked ? (
        <MdRemove className="size-3.5" />
      ) : checked ? (
        <MdCheck className="size-3.5" />
      ) : null}
    </button>
  );
}

interface CustomerFormState {
  name: string;
  email: string;
  phone: string;
  location: string;
  region: CustomerRegionSegment;
  orders: string;
  spent: string;
  isNew: boolean;
  avatar: string;
}

const DEFAULT_CUSTOMER_FORM: CustomerFormState = {
  name: "",
  email: "",
  phone: "+44 7700 900120",
  location: "",
  region: "Europe",
  orders: "1",
  spent: "148.00",
  isNew: true,
  avatar: "/imgs/products/p-2.jpg",
};

const GHANA_REGION_MATCHERS: readonly {
  region: string;
  keywords: readonly string[];
}[] = [
  {
    region: "Greater Accra",
    keywords: [
      "greater accra",
      "accra",
      "tema",
      "east legon",
      "cantonments",
      "osu",
      "airport",
      "madina",
      "spintex",
      "kasoa",
      "achimota",
      "adenta",
      "lashibi",
      "dansoman",
      "tesano",
      "dzorwulu",
    ],
  },
  {
    region: "Ashanti",
    keywords: ["ashanti", "kumasi", "adum", "obuasi", "ejisu", "tafo"],
  },
  {
    region: "Northern",
    keywords: ["northern", "tamale", "yendi", "savelugu"],
  },
  {
    region: "Western",
    keywords: ["western", "takoradi", "sekondi", "tarkwa"],
  },
  {
    region: "Central",
    keywords: ["central", "cape coast", "winneba", "mankessim", "elmina"],
  },
  {
    region: "Eastern",
    keywords: ["eastern", "koforidua", "nsawam", "akropong", "nkawkaw"],
  },
  {
    region: "Volta",
    keywords: ["volta", "ho ", "hohoe", "keta", "kpando", "aflao"],
  },
  {
    region: "Upper East",
    keywords: ["upper east", "bolgatanga", "navrongo", "bawku"],
  },
  {
    region: "Upper West",
    keywords: ["upper west", "wa ", "lawra", "tumu"],
  },
  {
    region: "Bono",
    keywords: ["bono region", "sunyani", "berekum", "dormaa"],
  },
  {
    region: "Bono East",
    keywords: ["bono east", "techiman", "kintampo", "atebubu"],
  },
  {
    region: "Ahafo",
    keywords: ["ahafo", "goaso", "bechem"],
  },
  {
    region: "Savannah",
    keywords: ["savannah", "damongo", "bole", "salaga"],
  },
  {
    region: "North East",
    keywords: ["north east", "nalerigu", "walewale", "gambaga"],
  },
  {
    region: "Oti",
    keywords: ["oti", "dambai", "nkwanta", "jasikan"],
  },
  {
    region: "Western North",
    keywords: ["western north", "sefwi", "bibiani", "wiawso"],
  },
];

function resolveGhanaRegion(location: string): string | null {
  const lower = ` ${location.toLowerCase()} `;
  for (const entry of GHANA_REGION_MATCHERS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.region;
    }
  }
  return null;
}

export function AdminCustomersView() {
  const [baseCustomers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [serverCustomers, setServerCustomers] = useState<AdminCustomerRow[]>(
    [],
  );
  const [pendingCustomerDelete, setPendingCustomerDelete] = useState<
    AdminCustomerRow[] | null
  >(null);
  const [isDeleteBusy, setIsDeleteBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/customers")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            available?: boolean;
            customers?: Array<{
              id: string;
              name: string;
              email: string;
              phone: string;
              location: string;
              region: string;
              ordersCount: number;
              totalSpent: number;
              avatarUrl: string;
              isNew: boolean;
              joinedDate: string;
            }>;
          } | null,
        ) => {
          if (
            cancelled ||
            !payload?.available ||
            !Array.isArray(payload.customers)
          ) {
            return;
          }

          const mapped: AdminCustomerRow[] = payload.customers.map((c) => {
            const validRegion: CustomerRegionSegment =
              c.region === "Europe" || c.region === "Asia"
                ? c.region
                : "Others";
            const dt = new Date(c.joinedDate);
            const joinedLabel = !Number.isNaN(dt.getTime())
              ? dt.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Dec 21, 2026";

            return {
              id: c.id,
              name: c.name,
              email: c.email,
              phone: c.phone || "020 000 0000",
              location: c.location,
              region: validRegion,
              orders: c.ordersCount,
              spent: Number(c.totalSpent),
              avatar: c.avatarUrl || "/imgs/products/p-2.jpg",
              isNew: Boolean(c.isNew),
              joinedDate: joinedLabel,
            };
          });
          setServerCustomers(mapped);
        },
      )
      .catch(() => {
        // Ignore fetch errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const customers = useMemo(() => {
    const merged = new Map<string, AdminCustomerRow>();
    for (const srv of serverCustomers) {
      merged.set(srv.email.toLowerCase(), srv);
    }
    for (const local of baseCustomers) {
      const key = local.email.toLowerCase();
      if (!merged.has(key)) {
        merged.set(key, local);
      }
    }
    return Array.from(merged.values());
  }, [serverCustomers, baseCustomers]);

  // Dynamic segment tabs: All Customers + New Customers + ONLY Ghana regions where customers actually exist
  const dynamicSegmentTabs = useMemo(() => {
    const ghanaRegionsPresent = new Set<string>();
    for (const c of customers) {
      const detected = resolveGhanaRegion(c.location);
      if (detected) ghanaRegionsPresent.add(detected);
    }
    return [
      "All Customers",
      "New Customers",
      ...Array.from(ghanaRegionsPresent).sort(),
    ];
  }, [customers]);

  const [activeTab, setActiveTab] = useState<string>("All Customers");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderTier, setOrderTier] = useState<OrderTierFilter>("all");
  const [minSpend, setMinSpend] = useState<MinSpendFilter>(0);

  // TanStack Table v9 controlled slices
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 8,
  });

  // Popovers, feedback & modals
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<AdminCustomerRow[] | null>(
    null,
  );

  const [inspectedCustomer, setInspectedCustomer] =
    useState<AdminCustomerRow | null>(null);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<CustomerFormState>(
    DEFAULT_CUSTOMER_FORM,
  );
  const [formError, setFormError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPopover && !inspectedCustomer && !modalMode) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        openPopover &&
        rootRef.current &&
        !(event.target as HTMLElement).closest("[data-customers-popover]")
      ) {
        setOpenPopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (modalMode) {
          setModalMode(null);
        } else if (inspectedCustomer) {
          setInspectedCustomer(null);
        } else {
          setOpenPopover(null);
        }
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openPopover, inspectedCustomer, modalMode]);

  useEffect(() => {
    if (!exportNotice) return;
    const timer = window.setTimeout(() => setExportNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [exportNotice]);

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return customers.filter((customer) => {
      if (activeTab === "All Customers") {
        // Show all customers
      } else if (activeTab === "New Customers") {
        if (!customer.isNew) return false;
      } else {
        const customerGhanaRegion = resolveGhanaRegion(customer.location);
        if (customerGhanaRegion !== activeTab) return false;
      }

      if (orderTier === "1-10" && customer.orders > 10) return false;
      if (
        orderTier === "11-25" &&
        (customer.orders < 11 || customer.orders > 25)
      ) {
        return false;
      }
      if (orderTier === "26+" && customer.orders < 26) return false;

      if (minSpend > 0 && customer.spent < minSpend) return false;

      if (
        query &&
        !customer.name.toLowerCase().includes(query) &&
        !customer.email.toLowerCase().includes(query) &&
        !customer.location.toLowerCase().includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [customers, activeTab, orderTier, minSpend, searchQuery]);

  const openAddCustomerModal = () => {
    setEditingId(null);
    setFormState(DEFAULT_CUSTOMER_FORM);
    setFormError(null);
    setModalMode("add");
    setOpenPopover(null);
  };

  const openEditCustomerModal = useCallback((customer: AdminCustomerRow) => {
    setEditingId(customer.id);
    setFormState({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      location: customer.location,
      region: customer.region,
      orders: String(customer.orders),
      spent: customer.spent.toFixed(2),
      isNew: customer.isNew,
      avatar: customer.avatar,
    });
    setFormError(null);
    setModalMode("edit");
    setOpenPopover(null);
  }, []);

  const handleCopyEmail = useCallback((customer: AdminCustomerRow) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(customer.email);
    }
    setCopiedId(customer.id);
    setOpenPopover(null);
    window.setTimeout(() => setCopiedId(null), 1800);
  }, []);

  const handleDeleteSingle = useCallback((customer: AdminCustomerRow) => {
    setOpenPopover(null);
    setPendingCustomerDelete([customer]);
  }, []);

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((k) => rowSelection[k]),
    [rowSelection],
  );

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const selectedSet = new Set(selectedIds);
    const targets = customers.filter((c) => selectedSet.has(c.id));
    if (targets.length === 0) return;
    setOpenPopover(null);
    setPendingCustomerDelete(targets);
  };

  const handleConfirmDeleteCustomers = useCallback(async () => {
    if (!pendingCustomerDelete || pendingCustomerDelete.length === 0) return;
    setIsDeleteBusy(true);
    try {
      const idsToDelete = new Set(pendingCustomerDelete.map((c) => c.id));
      const emailsToDelete = new Set(
        pendingCustomerDelete.map((c) => c.email.toLowerCase()),
      );

      setServerCustomers((prev) =>
        prev.filter(
          (c) =>
            !idsToDelete.has(c.id) &&
            !emailsToDelete.has(c.email.toLowerCase()),
        ),
      );
      setCustomers((prev) =>
        prev.filter(
          (c) =>
            !idsToDelete.has(c.id) &&
            !emailsToDelete.has(c.email.toLowerCase()),
        ),
      );
      setRowSelection((prev) => {
        const next = { ...prev };
        for (const id of idsToDelete) delete next[id];
        return next;
      });
      setInspectedCustomer((prev) =>
        prev && idsToDelete.has(prev.id) ? null : prev,
      );

      for (const customer of pendingCustomerDelete) {
        await fetch(
          `/api/customers?id=${encodeURIComponent(customer.id)}`,
          { method: "DELETE" },
        );
      }
      setExportNotice(
        pendingCustomerDelete.length === 1
          ? `Deleted customer ${pendingCustomerDelete[0].name}`
          : `Deleted ${pendingCustomerDelete.length} customers`,
      );
    } finally {
      setIsDeleteBusy(false);
      setPendingCustomerDelete(null);
    }
  }, [pendingCustomerDelete]);

  const handleUndoDelete = () => {
    if (!lastDeleted || lastDeleted.length === 0) return;
    setCustomers((prev) => {
      const existingIds = new Set(prev.map((c) => c.id));
      const toRestore = lastDeleted.filter((c) => !existingIds.has(c.id));
      return [...toRestore, ...prev];
    });
    setLastDeleted(null);
  };

  const handleExportCsv = (onlySelected = false) => {
    const selectedSet = new Set(selectedIds);
    const rowsToExport =
      onlySelected && selectedSet.size > 0
        ? customers.filter((c) => selectedSet.has(c.id))
        : selectedSet.size > 0
          ? filteredCustomers.filter((c) => selectedSet.has(c.id))
          : filteredCustomers;

    const csvHeader = [
      "Customer ID",
      "Name",
      "Email",
      "Location",
      "Region",
      "Orders",
      "Spent (GBP)",
      "Joined",
    ].join(",");

    const csvBody = rowsToExport
      .map((r) =>
        [
          r.id,
          `"${r.name.replace(/"/g, '""')}"`,
          `"${r.email.replace(/"/g, '""')}"`,
          `"${r.location.replace(/"/g, '""')}"`,
          r.region,
          r.orders,
          r.spent.toFixed(2),
          `"${r.joinedDate}"`,
        ].join(","),
      )
      .join("\n");

    const blob = new Blob([`${csvHeader}\n${csvBody}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dsmocks-customers.csv";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setExportNotice(
      `Exported ${rowsToExport.length} ${
        rowsToExport.length === 1 ? "customer" : "customers"
      }`,
    );
    setOpenPopover(null);
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = formState.name.trim();
    const trimmedEmail = formState.email.trim();
    const trimmedLocation = formState.location.trim();
    const parsedOrders = Number.parseInt(formState.orders, 10);
    const parsedSpent = Number.parseFloat(formState.spent);

    if (!trimmedName) {
      setFormError("Please enter the customer's full name.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!trimmedLocation) {
      setFormError("Please enter the customer's street or city location.");
      return;
    }

    const safeOrders =
      Number.isNaN(parsedOrders) || parsedOrders < 0 ? 0 : parsedOrders;
    const safeSpent =
      Number.isNaN(parsedSpent) || parsedSpent < 0
        ? 0
        : Number(parsedSpent.toFixed(2));

    if (modalMode === "edit" && editingId) {
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: trimmedName,
                email: trimmedEmail,
                phone: formState.phone.trim() || item.phone,
                location: trimmedLocation,
                region: formState.region,
                orders: safeOrders,
                spent: safeSpent,
                isNew: formState.isNew,
                avatar: formState.avatar,
              }
            : item,
        ),
      );
    } else {
      setCustomers((prev) => {
        const nextSerial = prev.length + 1;
        const created: AdminCustomerRow = {
          id: `cust-new-${nextSerial}`,
          name: trimmedName,
          email: trimmedEmail,
          phone: formState.phone.trim() || "+44 7700 900120",
          location: trimmedLocation,
          region: formState.region,
          orders: safeOrders,
          spent: safeSpent,
          isNew: formState.isNew,
          avatar: formState.avatar,
          joinedDate: "Dec 20, 2026",
        };
        return [created, ...prev];
      });
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }

    setModalMode(null);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          header: ({ table: tbl }) => (
            <CustomerCheckbox
              checked={tbl.getIsAllPageRowsSelected()}
              indeterminate={tbl.getIsSomePageRowsSelected()}
              ariaLabel="Select all customers on this page"
              onChange={(e) => tbl.getToggleAllPageRowsSelectedHandler()(e)}
            />
          ),
          cell: ({ row }) => (
            <CustomerCheckbox
              checked={row.getIsSelected()}
              ariaLabel={`Select ${row.original.name}`}
              onChange={(e) => row.getToggleSelectedHandler()(e)}
            />
          ),
        }),
        columnHelper.accessor("name", {
          header: "Customer",
          sortFn: "alphanumeric",
          cell: (info) => {
            const customer = info.row.original;
            return (
              <button
                type="button"
                onClick={() => setInspectedCustomer(customer)}
                className="group flex cursor-pointer items-center gap-3 text-left focus-visible:outline-none"
              >
                <span className="relative size-9.5 shrink-0 overflow-hidden rounded-full bg-[#eeeeef] ring-1 ring-black/[0.07]">
                  <Image
                    src={customer.avatar}
                    alt={customer.name}
                    width={76}
                    height={76}
                    sizes="38px"
                    className="h-full w-full object-cover object-[50%_15%]"
                  />
                </span>
                <span className="text-[13.5px] font-semibold text-[#141820] transition-colors duration-150 group-hover:text-primary">
                  {customer.name}
                </span>
              </button>
            );
          },
        }),
        columnHelper.accessor("email", {
          header: "Email",
          sortFn: "alphanumeric",
          cell: (info) => {
            const row = info.row.original;
            return (
              <span className="inline-flex items-center gap-2 text-[13px] text-[#343b46]">
                <span>{info.getValue()}</span>
                {copiedId === row.id && (
                  <span className="rounded-[2px] bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    Copied
                  </span>
                )}
              </span>
            );
          },
        }),
        columnHelper.accessor("location", {
          header: "Location",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="text-[13px] text-[#343b46]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("orders", {
          header: "Orders",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("spent", {
          header: "Spent",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
              {formatGbp(info.getValue())}
            </span>
          ),
        }),
        columnHelper.display({
          id: "actions",
          header: "Action",
          cell: (info) => {
            const customer = info.row.original;
            const menuKey = `row-${customer.id}`;
            const isMenuOpen = openPopover === menuKey;

            return (
              <div
                data-customers-popover
                className="relative inline-flex justify-end"
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  aria-label={`Actions for ${customer.name}`}
                  onClick={() =>
                    setOpenPopover((prev) =>
                      prev === menuKey ? null : menuKey,
                    )
                  }
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                    isMenuOpen
                      ? "bg-primary/10 text-primary"
                      : "bg-[#f4f6f9] text-[#5c6574] hover:bg-[#e9edf4] hover:text-[#141820]"
                  }`}
                >
                  <MdArrowDropDown className="size-5" />
                </button>

                {isMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1 w-44 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setInspectedCustomer(customer);
                        setOpenPopover(null);
                      }}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                    >
                      View Profile
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => openEditCustomerModal(customer)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                    >
                      Edit Customer
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleCopyEmail(customer)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                    >
                      Copy Email
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleDeleteSingle(customer)}
                      className="mt-0.5 flex w-full cursor-pointer items-center border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-[#d9383a] transition-opacity hover:opacity-80"
                    >
                      Delete Customer
                    </button>
                  </div>
                )}
              </div>
            );
          },
        }),
      ]),
    [
      openPopover,
      copiedId,
      openEditCustomerModal,
      handleCopyEmail,
      handleDeleteSingle,
    ],
  );

  // Clamp pageIndex during render without cascading effects
  const totalRows = filteredCustomers.length;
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
    features: customerTableFeatures,
    columns,
    data: filteredCustomers,
    getRowId: (row) => row.id,
    state: {
      rowSelection,
      sorting,
      pagination: effectivePagination,
    },
    onRowSelectionChange: setRowSelection,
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
  const paginationItems = buildCustomerPagination(safePageIndex + 1, pageCount);

  const activeFilterCount =
    (orderTier !== "all" ? 1 : 0) + (minSpend > 0 ? 1 : 0);

  return (
    <AdminShell activeSection="Customers">
      <div ref={rootRef} className="flex flex-col gap-5">
        {/* TOP SEGMENT & ACTIONS BAR */}
        <section
          aria-label="Customer segments and actions"
          className="flex flex-col justify-between gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center"
        >
          {/* Left: 5 Segment Tabs */}
          <div
            role="tablist"
            aria-label="Customer regional and lifecycle segments"
            className="inline-flex flex-wrap items-center gap-1 rounded-[3px] bg-[#f3f5f8] p-1"
          >
            {dynamicSegmentTabs.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setActiveTab(tab);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  className={`cursor-pointer rounded-[3px] px-3.5 py-2 text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                    isSelected
                      ? "bg-surface font-semibold text-primary shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                      : "font-medium text-[#4a5260] hover:text-[#141820]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Right: Export + Add Customers */}
          <div className="flex flex-wrap items-center gap-2.5">
            {exportNotice && (
              <span className="rounded-[3px] bg-[#e8f8f0] px-2.5 py-1.5 font-mono text-[11.5px] font-semibold text-[#188656]">
                {exportNotice}
              </span>
            )}

            <button
              type="button"
              onClick={() => handleExportCsv(false)}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[13px] font-semibold text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <MdOutlineFileDownload className="size-4.5" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={openAddCustomerModal}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] bg-primary px-4.5 text-[13px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              <MdAdd className="size-4.5" />
              <span>Add Customers</span>
            </button>
          </div>
        </section>

        {/* MAIN CUSTOMERS DIRECTORY CARD */}
        <section
          aria-label="Customer directory table"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          {/* Undo Delete Notice */}
          {lastDeleted && lastDeleted.length > 0 && (
            <div className="mx-5 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-[12.5px] sm:mx-6">
              <span className="text-[#141820]">
                Removed{" "}
                <strong className="font-semibold">
                  {lastDeleted.length === 1
                    ? lastDeleted[0].name
                    : `${lastDeleted.length} customers`}
                </strong>{" "}
                from the directory.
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
                  aria-label="Dismiss undo notice"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <MdClose className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* Toolbar: Filter + Search customer... (left) | Sort + More (right) */}
          <div className="flex flex-col justify-between gap-3.5 p-5 sm:px-6 sm:pt-6 sm:pb-5 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filter Button & Popover */}
              <div data-customers-popover className="relative">
                <button
                  type="button"
                  aria-expanded={openPopover === "filter"}
                  onClick={() =>
                    setOpenPopover((prev) =>
                      prev === "filter" ? null : "filter",
                    )
                  }
                  className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border px-3.5 text-[13px] font-medium transition-colors duration-150 ${
                    activeFilterCount > 0 || openPopover === "filter"
                      ? "border-primary bg-primary/8 font-semibold text-primary"
                      : "border-[#e5e9f0] bg-[#f3f5f8] text-[#2b313b] hover:border-primary/50"
                  }`}
                >
                  <MdOutlineFilterAlt className="size-4.5" />
                  <span>Filter</span>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex size-4.5 items-center justify-center rounded-[2px] bg-primary font-mono text-[10.5px] font-bold text-primary-foreground">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                {openPopover === "filter" && (
                  <div className="absolute top-full left-0 z-30 mt-1.5 w-72 origin-top-left rounded-[4px] border border-[#e3e7ef] bg-surface p-4 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.18)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-[#141820]">
                        Filter Customers
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderTier("all");
                            setMinSpend(0);
                          }}
                          className="cursor-pointer text-[11.5px] font-semibold text-primary hover:underline"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <div className="mt-3">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Order Frequency
                      </p>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: "all", label: "All Orders" },
                            { id: "1-10", label: "1–10 Orders" },
                            { id: "11-25", label: "11–25 Orders" },
                            { id: "26+", label: "26+ VIP" },
                          ] as const
                        ).map((tier) => (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => {
                              setOrderTier(tier.id);
                              setPagination((prev) => ({
                                ...prev,
                                pageIndex: 0,
                              }));
                            }}
                            className={`h-8 cursor-pointer rounded-[3px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                              orderTier === tier.id
                                ? "bg-primary text-primary-foreground"
                                : "border border-[#e3e7ef] bg-background text-[#3d4750] hover:border-primary/50"
                            }`}
                          >
                            {tier.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3.5">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Minimum Lifetime Spend
                      </p>
                      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { value: 0, label: "Any Spend" },
                            { value: 2500, label: "£2,500+" },
                            { value: 10000, label: "£10,000+" },
                            { value: 25000, label: "£25,000+" },
                          ] as const
                        ).map((sp) => (
                          <button
                            key={sp.value}
                            type="button"
                            onClick={() => {
                              setMinSpend(sp.value);
                              setPagination((prev) => ({
                                ...prev,
                                pageIndex: 0,
                              }));
                            }}
                            className={`h-8 cursor-pointer rounded-[3px] px-2.5 font-mono text-[11.5px] font-semibold transition-colors ${
                              minSpend === sp.value
                                ? "bg-primary text-primary-foreground"
                                : "border border-[#e3e7ef] bg-background text-[#3d4750] hover:border-primary/50"
                            }`}
                          >
                            {sp.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Search customer... */}
              <div className="group flex h-10 w-full items-center gap-2.5 rounded-[3px] border border-[#e5e9f0] bg-[#f3f5f8] px-3.5 transition-colors focus-within:border-primary focus-within:bg-surface sm:w-[270px]">
                <MdSearch className="size-4.5 shrink-0 text-[#525b68] group-focus-within:text-primary" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  placeholder="Search customer..."
                  aria-label="Search customer"
                  className="w-full bg-transparent text-[13px] font-medium text-[#141820] placeholder:text-[#8b94a3] focus:outline-none"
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

              {/* Contextual Bulk Selection Bar */}
              {selectedIds.length > 0 && (
                <div className="inline-flex h-10 items-center gap-2.5 rounded-[3px] border border-primary/25 bg-primary/[0.06] px-3 text-[12px]">
                  <span className="font-mono font-semibold text-primary">
                    {selectedIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => handleExportCsv(true)}
                    className="cursor-pointer font-semibold text-[#141820] hover:text-primary"
                  >
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    className="cursor-pointer font-semibold text-[#d9383a] hover:underline"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setRowSelection({})}
                    aria-label="Clear selection"
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                  >
                    <MdClose className="size-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right Toolbar Buttons: Sort (↓↑) + Overflow (...) */}
            <div className="flex items-center gap-2 self-end md:self-auto">
              {/* Sort Menu */}
              <div data-customers-popover className="relative">
                <button
                  type="button"
                  aria-label="Sort customers"
                  aria-expanded={openPopover === "sort"}
                  onClick={() =>
                    setOpenPopover((prev) => (prev === "sort" ? null : "sort"))
                  }
                  className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-[3px] border transition-colors duration-150 ${
                    sorting.length > 0 || openPopover === "sort"
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary/60 hover:text-primary"
                  }`}
                >
                  <MdSwapVert className="size-5" />
                </button>

                {openPopover === "sort" && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1.5 w-52 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
                  >
                    {(
                      [
                        { label: "Default Directory Order", next: [] },
                        {
                          label: "Spent: High to Low",
                          next: [{ id: "spent", desc: true }],
                        },
                        {
                          label: "Spent: Low to High",
                          next: [{ id: "spent", desc: false }],
                        },
                        {
                          label: "Orders: Most First",
                          next: [{ id: "orders", desc: true }],
                        },
                        {
                          label: "Customer: A to Z",
                          next: [{ id: "name", desc: false }],
                        },
                      ] as const
                    ).map((opt) => {
                      const isCurrent =
                        JSON.stringify(sorting) === JSON.stringify(opt.next);
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setSorting([...opt.next]);
                            setOpenPopover(null);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                            isCurrent
                              ? "bg-primary/8 font-semibold text-primary"
                              : "text-[#141820] hover:bg-background"
                          }`}
                        >
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Table More Options (...) */}
              <div data-customers-popover className="relative">
                <button
                  type="button"
                  aria-label="Table options"
                  aria-expanded={openPopover === "more"}
                  onClick={() =>
                    setOpenPopover((prev) => (prev === "more" ? null : "more"))
                  }
                  className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-[3px] border transition-colors duration-150 ${
                    openPopover === "more"
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary/60 hover:text-primary"
                  }`}
                >
                  <MdMoreHoriz className="size-5" />
                </button>

                {openPopover === "more" && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1.5 w-48 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        table.toggleAllPageRowsSelected(true);
                        setOpenPopover(null);
                      }}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                    >
                      Select Page ({currentRows.length})
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setRowSelection({});
                        setOpenPopover(null);
                      }}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                    >
                      Clear Selection
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleExportCsv(false)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                    >
                      Export Filtered CSV
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab("All Customers");
                        setSearchQuery("");
                        setOrderTier("all");
                        setMinSpend(0);
                        setSorting([]);
                        setOpenPopover(null);
                      }}
                      className="mt-0.5 flex w-full cursor-pointer items-center border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-muted-foreground hover:text-primary"
                    >
                      Reset All Views
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* DATA TABLE */}
          {totalRows === 0 ? (
            <div className="mx-6 mb-6 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#dfe4ed] bg-background/60 py-14 text-center">
              <p className="text-[14px] font-semibold text-[#141820]">
                No customers match these filters
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Try switching segments or clearing your search and spend
                filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("All Customers");
                  setSearchQuery("");
                  setOrderTier("all");
                  setMinSpend(0);
                }}
                className="mt-4 inline-flex h-8.5 cursor-pointer items-center rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                Show all customers
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr
                      key={headerGroup.id}
                      className="border-y border-[#eff2f6] text-[12.5px] font-medium text-[#7a8394]"
                    >
                      {headerGroup.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        const sortedState = header.column.getIsSorted();
                        const isSelectCol = header.id === "select";
                        const isActionCol = header.id === "actions";

                        return (
                          <th
                            key={header.id}
                            className={`py-3.5 font-medium ${
                              isSelectCol
                                ? "w-12 pl-5 pr-2 sm:pl-6"
                                : isActionCol
                                  ? "pr-5 pl-3 text-right sm:pr-6"
                                  : "px-3"
                            }`}
                          >
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="group inline-flex cursor-pointer items-center gap-1 font-medium text-[#7a8394] transition-colors hover:text-[#141820]"
                              >
                                <table.FlexRender header={header} />
                                {sortedState === "asc" ? (
                                  <MdArrowUpward className="size-3.5 text-primary" />
                                ) : sortedState === "desc" ? (
                                  <MdArrowDownward className="size-3.5 text-primary" />
                                ) : (
                                  <MdUnfoldMore className="size-3.5 text-[#b3bcc9] opacity-0 transition-opacity group-hover:opacity-100" />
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

                <tbody className="divide-y divide-[#eff2f6]">
                  {currentRows.map((row) => {
                    const isSelected = row.getIsSelected();
                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors duration-150 ${
                          isSelected
                            ? "bg-primary/[0.04]"
                            : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f8f9fb]"
                        }`}
                      >
                        {row.getAllCells().map((cell) => {
                          const isSelectCol = cell.column.id === "select";
                          const isActionCol = cell.column.id === "actions";

                          return (
                            <td
                              key={cell.id}
                              className={`py-3.5 align-middle ${
                                isSelectCol
                                  ? "w-12 pl-5 pr-2 sm:pl-6"
                                  : isActionCol
                                    ? "pr-5 pl-3 text-right sm:pr-6"
                                    : "px-3"
                              }`}
                            >
                              <table.FlexRender cell={cell} />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* CENTERED BOTTOM PAGINATION BAR (< 1 2 [3] 4 5 6 ... 24 >) */}
          <div className="flex items-center justify-center border-t border-[#eff2f6] px-5 py-5">
            <nav
              aria-label="Customer table pagination"
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                aria-label="Previous page"
                className="inline-flex size-8.5 cursor-pointer items-center justify-center rounded-[3px] text-[#2b313b] transition-colors duration-150 hover:bg-[#f3f5f8] hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
              >
                <MdChevronLeft className="size-5" />
              </button>

              {paginationItems.map((item) => {
                if (item === "ellipsis-start" || item === "ellipsis-end") {
                  return (
                    <span
                      key={item}
                      className="inline-flex size-8.5 items-center justify-center font-mono text-[13px] text-[#7a8394]"
                    >
                      ...
                    </span>
                  );
                }

                const isCurrent = item === safePageIndex + 1;
                return (
                  <button
                    key={item}
                    type="button"
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => table.setPageIndex(item - 1)}
                    className={`inline-flex size-8.5 cursor-pointer items-center justify-center rounded-[3px] font-mono text-[13px] tabular-nums transition-colors duration-150 ${
                      isCurrent
                        ? "bg-primary/[0.12] font-bold text-primary"
                        : "font-medium text-[#4a5260] hover:bg-[#f3f5f8] hover:text-[#141820]"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                aria-label="Next page"
                className="inline-flex size-8.5 cursor-pointer items-center justify-center rounded-[3px] text-[#2b313b] transition-colors duration-150 hover:bg-[#f3f5f8] hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
              >
                <MdChevronRight className="size-5" />
              </button>
            </nav>
          </div>
        </section>
      </div>

      {/* CUSTOMER PROFILE QUICK-INSPECT MODAL */}
      {inspectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Customer profile for ${inspectedCustomer.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setInspectedCustomer(null)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-md rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <span className="relative size-13 shrink-0 overflow-hidden rounded-full bg-[#eeeeef] ring-1 ring-black/[0.08]">
                  <Image
                    src={inspectedCustomer.avatar}
                    alt={inspectedCustomer.name}
                    width={104}
                    height={104}
                    sizes="52px"
                    className="h-full w-full object-cover object-[50%_15%]"
                  />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[17px] font-semibold text-[#141820]">
                      {inspectedCustomer.name}
                    </h3>
                    {inspectedCustomer.isNew && (
                      <span className="rounded-[2px] bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary uppercase">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-muted-foreground">
                    {inspectedCustomer.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedCustomer(null)}
                aria-label="Close customer profile"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <MdClose className="size-5" />
              </button>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-[3px] border border-[#eff2f6] bg-background p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Lifetime Spent
                </dt>
                <dd className="mt-0.5 font-mono text-[16px] font-bold text-primary tabular-nums">
                  {formatGbp(inspectedCustomer.spent)}
                </dd>
              </div>

              <div className="rounded-[3px] border border-[#eff2f6] bg-background p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Total Orders
                </dt>
                <dd className="mt-0.5 font-mono text-[16px] font-bold text-[#141820] tabular-nums">
                  {inspectedCustomer.orders}
                </dd>
              </div>

              <div className="col-span-2 rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Primary Shipping Location
                </dt>
                <dd className="mt-0.5 font-medium text-[#141820]">
                  {inspectedCustomer.location}
                </dd>
              </div>

              <div className="rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">Phone</dt>
                <dd className="mt-0.5 font-mono text-[12px] text-[#141820]">
                  {inspectedCustomer.phone}
                </dd>
              </div>

              <div className="rounded-[3px] border border-[#eff2f6] p-3">
                <dt className="text-[11px] text-muted-foreground">
                  Customer Since
                </dt>
                <dd className="mt-0.5 font-mono text-[12px] text-[#141820]">
                  {inspectedCustomer.joinedDate}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setInspectedCustomer(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#3d4750] hover:border-[#141820]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectedCustomer;
                  setInspectedCustomer(null);
                  openEditCustomerModal(target);
                }}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                Edit Customer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT CUSTOMER MODAL */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modalMode === "add" ? "Add Customer" : "Edit Customer"
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setModalMode(null)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <form
            onSubmit={handleFormSubmit}
            className="relative z-10 w-full max-w-lg rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#eff2f6] pb-3.5">
              <div>
                <h3 className="text-[18px] font-semibold text-[#141820]">
                  {modalMode === "add" ? "Add Customer" : "Edit Customer"}
                </h3>
                <p className="text-[12px] text-muted-foreground">
                  Save patron contact details, delivery address, and regional
                  segment.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <MdClose className="size-5" />
              </button>
            </div>

            {formError && (
              <p className="mt-3 rounded-[3px] bg-[#fee2e2] px-3 py-2 text-[12px] font-medium text-[#c83232]">
                {formError}
              </p>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cust-name"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Full Name
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Ama Osei-Bonsu"
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-email"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Email Address
                </label>
                <input
                  id="cust-email"
                  type="email"
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="e.g. ama@example.com"
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="cust-location"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Location
                </label>
                <input
                  id="cust-location"
                  type="text"
                  value={formState.location}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      location: e.target.value,
                    }))
                  }
                  placeholder="e.g. 405 Kings Road, Chelsea, London"
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-region"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Region Segment
                </label>
                <select
                  id="cust-region"
                  value={formState.region}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      region: e.target.value as CustomerRegionSegment,
                    }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                >
                  <option value="Europe">From Europe</option>
                  <option value="Asia">Asia</option>
                  <option value="Others">Others (Ghana, Americas, etc.)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="cust-phone"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Phone Number
                </label>
                <input
                  id="cust-phone"
                  type="text"
                  value={formState.phone}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[12.5px] text-[#141820] focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-orders"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Orders Count
                </label>
                <input
                  id="cust-orders"
                  type="number"
                  min="0"
                  value={formState.orders}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      orders: e.target.value,
                    }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cust-spent"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Total Spent (£)
                </label>
                <input
                  id="cust-spent"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formState.spent}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, spent: e.target.value }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="block text-[12px] font-semibold text-[#141820]">
                  Profile Avatar
                </span>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {CUSTOMER_AVATAR_POOL.slice(0, 6).map((src) => {
                    const selected = formState.avatar === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() =>
                          setFormState((prev) => ({ ...prev, avatar: src }))
                        }
                        className={`relative size-9.5 cursor-pointer overflow-hidden rounded-full transition-transform active:scale-95 ${
                          selected
                            ? "ring-2 ring-primary ring-offset-2"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      >
                        <Image
                          src={src}
                          alt="Avatar option"
                          width={76}
                          height={76}
                          sizes="38px"
                          className="h-full w-full object-cover object-[50%_15%]"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] hover:border-[#141820] hover:text-[#141820]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] hover:bg-[#054aa3]"
              >
                {modalMode === "add" ? "Add Customer" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Confirmation Modal (Delete Customer(s) — Zero shadcn) */}
      {pendingCustomerDelete && pendingCustomerDelete.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-delete-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            onClick={() => {
              if (!isDeleteBusy) setPendingCustomerDelete(null);
            }}
            className="fixed inset-0 bg-[#141820]/45 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-[440px] rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-[0_24px_60px_-14px_rgba(15,23,42,0.32)]">
            <h2
              id="customer-delete-modal-title"
              className="font-serif text-[24px] leading-tight text-[#141820]"
            >
              {pendingCustomerDelete.length === 1
                ? "Delete this customer?"
                : `Delete ${pendingCustomerDelete.length} customers?`}
            </h2>

            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c6574]">
              {pendingCustomerDelete.length === 1 ? (
                <>
                  You are about to permanently remove{" "}
                  <strong className="text-[#141820]">
                    {pendingCustomerDelete[0].name}
                  </strong>{" "}
                  ({pendingCustomerDelete[0].email}) from the system. This
                  action cannot be undone.
                </>
              ) : (
                <>
                  You are about to permanently remove{" "}
                  <strong className="text-[#141820]">
                    {pendingCustomerDelete.length} selected customers
                  </strong>{" "}
                  from the system. This action cannot be undone.
                </>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                disabled={isDeleteBusy}
                onClick={() => setPendingCustomerDelete(null)}
                className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] transition-colors hover:border-[#141820] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleteBusy}
                onClick={() => void handleConfirmDeleteCustomers()}
                className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] bg-[#c83232] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#a92626] disabled:opacity-60"
              >
                {isDeleteBusy
                  ? "Deleting..."
                  : pendingCustomerDelete.length === 1
                    ? "Delete Customer"
                    : "Delete Selected"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
