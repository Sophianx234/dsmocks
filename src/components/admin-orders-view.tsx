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
import dynamic from "next/dynamic";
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
  MdArrowDownward,
  MdArrowUpward,
  MdCalendarToday,
  MdCheck,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdErrorOutline,
  MdKeyboardArrowDown,
  MdLocationOn,
  MdMoreHoriz,
  MdNorthEast,
  MdOutlineFileDownload,
  MdRemove,
  MdSearch,
  MdSignalCellularAlt,
  MdTune,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminShell, matchesAdminDateRange } from "@/components/admin-shell";
import {
  getVerifiedAdminOrdersServerSnapshot,
  loadVerifiedAdminOrders,
  ORDERS_TIMEFRAMES,
  subscribeVerifiedAdminOrders,
  upsertVerifiedAdminOrder,
  type AdminOrderFulfillmentStatus,
  type AdminOrderRecord,
  type OrderLineItem,
  type OrderPaymentMethod,
  type OrdersTimeframe,
} from "@/data/admin-orders";
import { CATALOG_PRODUCTS, STANDARD_SIZES, type StandardSize } from "@/data/products";

const OrderLocationMap = dynamic(
  () => import("@/components/order-location-map"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-[4px] border border-[#dfe4ed] bg-[#f3f5f8] font-mono text-[12px] text-muted-foreground">
        Loading customer MapTiler pin...
      </div>
    ),
  },
);

const PAGE_SIZE_CHOICES = [10, 15, 20, 25] as const;

const FULFILLMENT_FILTERS: readonly ("All" | AdminOrderFulfillmentStatus)[] = [
  "All",
  "Order Placed",
  "Picked",
  "Packed",
  "Shipped",
  "Delivered",
  "Processing",
  "Returned",
];

const PAYMENT_FILTERS: readonly ("All" | OrderPaymentMethod)[] = [
  "All",
  "Store Credit",
  "Visa 4444",
  "Paystack •• 4821",
  "MTN MoMo",
  "Mastercard 8819",
];

const ordersTableFeatures = tableFeatures({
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
  typeof ordersTableFeatures,
  AdminOrderRecord
>();

function formatGbp(amount: number): string {
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildOrdersPagination(
  currentPageOneBased: number,
  totalPages: number,
): (number | "ellipsis-start" | "ellipsis-end")[] {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  // Matches reference footer: < Previous [1] [2] [3] [...] [10] Next >
  if (currentPageOneBased <= 3) {
    return [1, 2, 3, "ellipsis-end", totalPages];
  }
  if (currentPageOneBased >= totalPages - 2) {
    return [1, "ellipsis-start", totalPages - 2, totalPages - 1, totalPages];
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

function FulfillmentBadge({
  status,
}: {
  status: AdminOrderFulfillmentStatus;
}) {
  const styles: Record<AdminOrderFulfillmentStatus, string> = {
    "Order Placed": "bg-[#f1f5f9] text-[#334155]",
    Picked: "bg-[#fef3c7] text-[#b45309]",
    Packed: "bg-[#ede9fe] text-[#6d28d9]",
    Delivered: "bg-[#e6f7ee] text-[#15803d]",
    Shipped: "bg-[#e7f1ff] text-[#0656be]",
    Processing: "bg-[#fef3c7] text-[#b45309]",
    Returned: "bg-[#fee2e2] text-[#c83232]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2.5 py-1 text-[11.5px] leading-none font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

interface OrderCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  ariaLabel: string;
  onChange: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

function OrderCheckbox({
  checked,
  indeterminate = false,
  ariaLabel,
  onChange,
}: OrderCheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`inline-flex size-[17px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-[#aab3c2] bg-surface hover:border-primary"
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

interface ManualOrderFormState {
  buyer: string;
  buyerEmail: string;
  buyerPhone: string;
  productId: string;
  quantity: string;
  paymentMethod: OrderPaymentMethod;
  address: string;
  city: string;
  country: string;
  lat: string;
  lng: string;
}

const DEFAULT_MANUAL_ORDER: ManualOrderFormState = {
  buyer: "",
  buyerEmail: "",
  buyerPhone: "020 481 9201",
  productId: "p-3",
  quantity: "1",
  paymentMethod: "Paystack •• 4821",
  address: "28 Lagos Avenue, East Legon",
  city: "Accra",
  country: "Ghana",
  lat: "5.6361",
  lng: "-0.1658",
};

export function AdminOrdersView() {
  const verifiedLocalOrders = useSyncExternalStore(
    subscribeVerifiedAdminOrders,
    loadVerifiedAdminOrders,
    getVerifiedAdminOrdersServerSnapshot,
  );
  const [baseOrders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [d1Orders, setD1Orders] = useState<AdminOrderRecord[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<
    | {
        kind: "status";
        order: AdminOrderRecord;
        nextStatus: AdminOrderFulfillmentStatus;
      }
    | { kind: "delete"; order: AdminOrderRecord }
    | null
  >(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/orders")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            available?: boolean;
            orders?: Array<{
              id: string;
              orderNumber: string;
              customerName: string;
              customerEmail: string;
              customerPhone: string;
              collectionSummary: string;
              itemsJson: string;
              total: number;
              shippingFee: number;
              paymentMethod: string;
              paystackReference?: string | null;
              paymentStatus: string;
              paidAt?: string | null;
              status: string;
              deliveryAddress: string;
              deliveryCity: string;
              deliveryRegion: string;
              deliveryCountry: string;
              deliveryPostalCode: string;
              deliveryLat: number;
              deliveryLng: number;
              landmarkNote: string;
              createdAt: string;
            }>;
          } | null,
        ) => {
          if (
            cancelled ||
            !payload?.available ||
            !Array.isArray(payload.orders)
          ) {
            return;
          }
          const mapped: AdminOrderRecord[] = payload.orders
            .filter((row) => row.paymentStatus !== "Failed")
            .map((row) => {
              let parsedItems: OrderLineItem[] = [
                {
                  productId: "p-3",
                  title: row.collectionSummary,
                  image: "/imgs/products/p-3.jpg",
                  size: "L",
                  quantity: 1,
                  unitPrice: Number(row.total),
                },
              ];
              try {
                const raw = JSON.parse(row.itemsJson) as Array<{
                  productId?: string;
                  title?: string;
                  image?: string;
                  size?: string;
                  quantity?: number;
                  unitPrice?: number;
                }>;
                if (Array.isArray(raw) && raw.length > 0) {
                  parsedItems = raw.map((li) => ({
                    productId: li.productId || "p-3",
                    title: li.title || "Midnight Woven Batakari",
                    image: li.image || "/imgs/products/p-3.jpg",
                    size: STANDARD_SIZES.includes(li.size as StandardSize)
                      ? (li.size as StandardSize)
                      : "L",
                    quantity: li.quantity || 1,
                    unitPrice: Number(li.unitPrice || row.total),
                  }));
                }
              } catch {
                // Keep default fallback line item
              }

              const createdDate = new Date(row.createdAt);
              const validDate = !Number.isNaN(createdDate.getTime());
              const dateLabel = validDate
                ? `${String(createdDate.getUTCMonth() + 1).padStart(2, "0")}/${String(createdDate.getUTCDate()).padStart(2, "0")}/${String(createdDate.getUTCFullYear()).slice(-2)}`
                : "12/21/26";
              const timeLabel = validDate
                ? `${String(createdDate.getUTCHours()).padStart(2, "0")}:${String(createdDate.getUTCMinutes()).padStart(2, "0")} GMT`
                : "16:00 GMT";

              const validPayments: OrderPaymentMethod[] = [
                "Paystack •• 4821",
                "Visa 4444",
                "Store Credit",
                "MTN MoMo",
                "Mastercard 8819",
              ];
              const mappedPayment: OrderPaymentMethod = validPayments.includes(
                row.paymentMethod as OrderPaymentMethod,
              )
                ? (row.paymentMethod as OrderPaymentMethod)
                : "Paystack •• 4821";

              const validStatuses: AdminOrderFulfillmentStatus[] = [
                "Order Placed",
                "Picked",
                "Packed",
                "Delivered",
                "Shipped",
                "Processing",
                "Returned",
              ];
              const mappedStatus: AdminOrderFulfillmentStatus =
                validStatuses.includes(
                  row.status as AdminOrderFulfillmentStatus,
                )
                  ? (row.status as AdminOrderFulfillmentStatus)
                  : "Order Placed";

              return {
                uid: row.id,
                orderId: row.orderNumber.startsWith("#")
                  ? row.orderNumber
                  : `#${row.orderNumber}`,
                collectionItem: row.collectionSummary,
                buyer: row.customerName,
                buyerEmail: row.customerEmail,
                buyerPhone: row.customerPhone || "020 000 0000",
                buyerAvatar: "/imgs/products/p-3.jpg",
                date: dateLabel,
                placedAtTime: timeLabel,
                total: Number(row.total),
                shippingFee: Number(row.shippingFee || 0),
                paymentMethod: mappedPayment,
                paystackReference: row.paystackReference || undefined,
                paymentStatus: row.paymentStatus || "Paid",
                paidAt: row.paidAt || undefined,
                status: mappedStatus,
                deliveryPin: {
                  address: row.deliveryAddress,
                  city: row.deliveryCity,
                  region: row.deliveryRegion,
                  country: row.deliveryCountry,
                  postalCode: row.deliveryPostalCode,
                  lat: Number(row.deliveryLat || 5.6037),
                  lng: Number(row.deliveryLng || -0.187),
                  landmarkNote: row.landmarkNote,
                },
                items: parsedItems,
              };
            });

          setD1Orders(mapped);
        },
      )
      .catch(() => {
        // Ignore outside workerd
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const orders = useMemo(() => {
    const seenOrderIds = new Set<string>();
    const combined: AdminOrderRecord[] = [];
    for (const item of [...d1Orders, ...verifiedLocalOrders, ...baseOrders]) {
      const key = item.orderId.toUpperCase();
      if (!seenOrderIds.has(key)) {
        seenOrderIds.add(key);
        combined.push(item);
      }
    }
    return combined;
  }, [d1Orders, verifiedLocalOrders, baseOrders]);
  const [timeframe, setTimeframe] = useState<OrdersTimeframe>("Today");
  const [datePresetIndex, setDatePresetIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "All" | AdminOrderFulfillmentStatus
  >("Order Placed");
  const [paymentFilter, setPaymentFilter] = useState<
    "All" | OrderPaymentMethod
  >("All");

  // TanStack Table v9 state slices
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  // Popovers, notices & drawers
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [infoTooltip, setInfoTooltip] = useState<
    "revenue" | "orders" | "returns" | null
  >(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [lastDeleted, setLastDeleted] = useState<AdminOrderRecord | null>(null);

  // Selected order for "View Order Details" slide-over drawer (with MapTiler map)
  const [selectedOrderUid, setSelectedOrderUid] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [manualForm, setManualForm] =
    useState<ManualOrderFormState>(DEFAULT_MANUAL_ORDER);
  const [manualError, setManualError] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  const activeOrder = useMemo(
    () => orders.find((o) => o.uid === selectedOrderUid) ?? null,
    [orders, selectedOrderUid],
  );

  useEffect(() => {
    if (!openPopover && !selectedOrderUid && !isCreateModalOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        openPopover &&
        rootRef.current &&
        !(event.target as HTMLElement).closest("[data-orders-popover]")
      ) {
        setOpenPopover(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (pendingConfirm && !isConfirmBusy) {
          setPendingConfirm(null);
        } else if (isCreateModalOpen) {
          setIsCreateModalOpen(false);
        } else if (selectedOrderUid) {
          setSelectedOrderUid(null);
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
  }, [openPopover, selectedOrderUid, isCreateModalOpen, pendingConfirm, isConfirmBusy]);

  useEffect(() => {
    if (!actionBanner) return;
    const timer = window.setTimeout(() => setActionBanner(null), 2800);
    return () => window.clearTimeout(timer);
  }, [actionBanner]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (!matchesAdminDateRange(ord.paidAt || ord.date, datePresetIndex)) {
        return false;
      }
      if (statusFilter !== "All" && ord.status !== statusFilter) return false;
      if (paymentFilter !== "All" && ord.paymentMethod !== paymentFilter) {
        return false;
      }
      if (
        q &&
        !ord.orderId.toLowerCase().includes(q) &&
        !ord.buyer.toLowerCase().includes(q) &&
        !ord.collectionItem.toLowerCase().includes(q) &&
        !ord.paymentMethod.toLowerCase().includes(q) &&
        !ord.deliveryPin.city.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, datePresetIndex, statusFilter, paymentFilter, searchQuery]);

  const selectedIds = useMemo(
    () => Object.keys(rowSelection).filter((k) => rowSelection[k]),
    [rowSelection],
  );

  const requestUpdateOrderStatus = useCallback(
    (uid: string, nextStatus: AdminOrderFulfillmentStatus) => {
      const target = orders.find((o) => o.uid === uid);
      if (!target || target.status === nextStatus) {
        setOpenPopover(null);
        return;
      }
      setOpenPopover(null);
      setPendingConfirm({ kind: "status", order: target, nextStatus });
    },
    [orders],
  );

  const requestDeleteOrder = useCallback((record: AdminOrderRecord) => {
    setOpenPopover(null);
    setPendingConfirm({ kind: "delete", order: record });
  }, []);

  const handleConfirmAction = useCallback(async () => {
    if (!pendingConfirm) return;
    setIsConfirmBusy(true);

    try {
      if (pendingConfirm.kind === "status") {
        const { order, nextStatus } = pendingConfirm;
        const updatedRecord: AdminOrderRecord = {
          ...order,
          status: nextStatus,
        };

        setD1Orders((prev) =>
          prev.map((o) =>
            o.uid === order.uid || o.orderId === order.orderId
              ? updatedRecord
              : o,
          ),
        );
        setOrders((prev) =>
          prev.map((o) =>
            o.uid === order.uid || o.orderId === order.orderId
              ? updatedRecord
              : o,
          ),
        );
        upsertVerifiedAdminOrder(updatedRecord);

        await fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: order.orderId,
            status: nextStatus,
          }),
        });

        if (nextStatus === "Delivered" && statusFilter === "All") {
          setSelectedOrderUid((prev) => (prev === order.uid ? null : prev));
        }

        setActionBanner(
          nextStatus === "Delivered"
            ? `${order.orderId} marked Delivered and moved out of active table`
            : `Updated ${order.orderId} tracking to ${nextStatus}`,
        );
      } else {
        const { order } = pendingConfirm;
        setD1Orders((prev) =>
          prev.filter(
            (o) => o.uid !== order.uid && o.orderId !== order.orderId,
          ),
        );
        setOrders((prev) =>
          prev.filter(
            (o) => o.uid !== order.uid && o.orderId !== order.orderId,
          ),
        );
        setRowSelection((prev) => {
          if (!prev[order.uid]) return prev;
          const next = { ...prev };
          delete next[order.uid];
          return next;
        });
        setSelectedOrderUid((prev) => (prev === order.uid ? null : prev));

        await fetch(
          `/api/orders?orderId=${encodeURIComponent(order.orderId)}`,
          { method: "DELETE" },
        );

        setActionBanner(`Deleted order ${order.orderId}`);
      }
    } catch {
      setActionBanner("Could not persist change to server — please retry.");
    } finally {
      setIsConfirmBusy(false);
      setPendingConfirm(null);
    }
  }, [pendingConfirm, statusFilter]);

  const handleUpdateOrderStatus = requestUpdateOrderStatus;
  const handleDeleteOrder = requestDeleteOrder;

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    setOrders((prev) => {
      if (prev.some((o) => o.uid === lastDeleted.uid)) return prev;
      return [lastDeleted, ...prev];
    });
    setLastDeleted(null);
  };

  const handleCopyOrderId = useCallback((orderId: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(orderId);
    }
    setOpenPopover(null);
    setActionBanner(`Copied ${orderId} to clipboard`);
  }, []);

  const handleBulkDeliver = () => {
    if (selectedIds.length === 0) {
      setActionBanner("Select one or more order rows first");
      setOpenPopover(null);
      return;
    }
    const idSet = new Set(selectedIds);
    const targets = orders.filter((o) => idSet.has(o.uid));
    setD1Orders((prev) =>
      prev.map((o) => (idSet.has(o.uid) ? { ...o, status: "Delivered" } : o)),
    );
    setOrders((prev) =>
      prev.map((o) => (idSet.has(o.uid) ? { ...o, status: "Delivered" } : o)),
    );
    for (const target of targets) {
      upsertVerifiedAdminOrder({ ...target, status: "Delivered" });
      void fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: target.orderId,
          status: "Delivered",
        }),
      }).catch(() => {});
    }
    setRowSelection({});
    setOpenPopover(null);
    setActionBanner(`Marked ${selectedIds.length} orders as Delivered`);
  };

  const handleExportCsv = () => {
    const selectedSet = new Set(selectedIds);
    const rowsToExport =
      selectedSet.size > 0
        ? filteredOrders.filter((o) => selectedSet.has(o.uid))
        : filteredOrders;

    const header = [
      "Order ID",
      "Collection Item",
      "Buyer",
      "Email",
      "Date",
      "Total (GBP)",
      "Refund / Payment Method",
      "Status",
      "Pinned Address",
      "City",
      "Country",
      "Latitude",
      "Longitude",
    ].join(",");

    const body = rowsToExport
      .map((o) =>
        [
          o.orderId,
          `"${o.collectionItem.replace(/"/g, '""')}"`,
          `"${o.buyer.replace(/"/g, '""')}"`,
          `"${o.buyerEmail}"`,
          o.date,
          o.total.toFixed(2),
          `"${o.paymentMethod}"`,
          o.status,
          `"${o.deliveryPin.address.replace(/"/g, '""')}"`,
          `"${o.deliveryPin.city}"`,
          `"${o.deliveryPin.country}"`,
          o.deliveryPin.lat.toFixed(5),
          o.deliveryPin.lng.toFixed(5),
        ].join(","),
      )
      .join("\n");

    const blob = new Blob([`${header}\n${body}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dsmocks-orders.csv";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setOpenPopover(null);
    setActionBanner(
      `Exported ${rowsToExport.length} ${
        rowsToExport.length === 1 ? "order" : "orders"
      } to CSV`,
    );
  };

  const handleManualOrderSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const buyerName = manualForm.buyer.trim();
    const buyerEmail = manualForm.buyerEmail.trim();
    const address = manualForm.address.trim();
    const city = manualForm.city.trim();
    const qty = Math.max(1, Number.parseInt(manualForm.quantity, 10) || 1);
    const lat = Number.parseFloat(manualForm.lat);
    const lng = Number.parseFloat(manualForm.lng);

    if (!buyerName) {
      setManualError("Enter the customer's full name.");
      return;
    }
    if (!buyerEmail || !buyerEmail.includes("@")) {
      setManualError("Enter a valid customer email.");
      return;
    }
    if (!address || !city) {
      setManualError("Enter the customer's pinned delivery street and city.");
      return;
    }

    const chosenProduct =
      CATALOG_PRODUCTS.find((p) => p.id === manualForm.productId) ??
      CATALOG_PRODUCTS[0];
    const shippingFee = manualForm.country === "Ghana" ? 5.0 : 12.0;
    const total = Number(
      (chosenProduct.numericPrice * qty + shippingFee).toFixed(2),
    );
    const nextNumber = 443273829 + orders.length;

    const created: AdminOrderRecord = {
      uid: `ord-manual-${orders.length + 1}`,
      orderId: `#${nextNumber}`,
      collectionItem:
        qty > 1 ? `${chosenProduct.title} (×${qty})` : chosenProduct.title,
      buyer: buyerName,
      buyerEmail,
      buyerPhone: manualForm.buyerPhone.trim() || "020 481 9201",
      buyerAvatar: chosenProduct.image,
      date: "12/20/26",
      placedAtTime: "11:10 GMT",
      total,
      shippingFee,
      paymentMethod: manualForm.paymentMethod,
      status: "Processing",
      deliveryPin: {
        address,
        city,
        region: city,
        country: manualForm.country.trim() || "Ghana",
        postalCode: "GA-102-4410",
        lat: Number.isNaN(lat) ? 5.6361 : lat,
        lng: Number.isNaN(lng) ? -0.1658 : lng,
        landmarkNote: "Pinned during manual atelier dispatch entry",
      },
      items: [
        {
          productId: chosenProduct.id,
          title: chosenProduct.title,
          image: chosenProduct.image,
          size: chosenProduct.sizes[0] ?? "L",
          quantity: qty,
          unitPrice: chosenProduct.numericPrice,
        },
      ],
    };

    setOrders((prev) => [created, ...prev]);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    setIsCreateModalOpen(false);
    setSelectedOrderUid(created.uid);
  };

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          header: ({ table: tbl }) => (
            <OrderCheckbox
              checked={tbl.getIsAllPageRowsSelected()}
              indeterminate={tbl.getIsSomePageRowsSelected()}
              ariaLabel="Select all orders on this page"
              onChange={(e) => tbl.getToggleAllPageRowsSelectedHandler()(e)}
            />
          ),
          cell: ({ row }) => (
            <OrderCheckbox
              checked={row.getIsSelected()}
              ariaLabel={`Select order ${row.original.orderId}`}
              onChange={(e) => row.getToggleSelectedHandler()(e)}
            />
          ),
        }),
        columnHelper.accessor("orderId", {
          header: "Order Id",
          sortFn: "alphanumeric",
          cell: (info) => {
            const ord = info.row.original;
            return (
              <button
                type="button"
                onClick={() => setSelectedOrderUid(ord.uid)}
                title="View order details & MapTiler pin"
                className="cursor-pointer font-mono text-[13px] font-semibold text-[#141820] transition-colors duration-150 hover:text-primary hover:underline"
              >
                {info.getValue()}
              </button>
            );
          },
        }),
        columnHelper.accessor("collectionItem", {
          header: "Collection",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="line-clamp-1 max-w-[215px] text-[13px] font-medium text-[#141820]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("buyer", {
          header: "Buyer",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="text-[13px] font-medium text-[#141820]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("date", {
          header: "Date",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="font-mono text-[12.5px] font-medium text-[#2b313b] tabular-nums">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("total", {
          header: "Total",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
              {formatGbp(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("paymentMethod", {
          header: "Payment / Status",
          sortFn: "alphanumeric",
          cell: (info) => {
            const ord = info.row.original;
            return (
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-medium text-[#141820]">
                    {info.getValue()}
                  </span>
                  {ord.paymentStatus === "Paid" && (
                    <span className="rounded-[2px] bg-[#e6f7ee] px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold text-[#15803d]">
                      PAID
                    </span>
                  )}
                </div>
                
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "actions",
          header: "",
          cell: (info) => {
            const ord = info.row.original;
            const rowKey = `ord-menu-${ord.uid}`;
            const isOpen = openPopover === rowKey;

            return (
              <div
                data-orders-popover
                className="relative flex items-center justify-end"
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  aria-label={`Actions for order ${ord.orderId}`}
                  onClick={() =>
                    setOpenPopover((prev) => (prev === rowKey ? null : rowKey))
                  }
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] transition-colors duration-150 ${
                    isOpen
                      ? "bg-primary/10 text-primary"
                      : "text-[#2b313b] hover:bg-[#f3f5f8] hover:text-primary"
                  }`}
                >
                  <MdMoreHoriz className="size-5" />
                </button>

                {isOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1 w-52 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.18)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSelectedOrderUid(ord.uid);
                        setOpenPopover(null);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary/8"
                    >
                      <span>View Order Details</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() =>
                        handleUpdateOrderStatus(
                          ord.uid,
                          ord.status === "Delivered" ? "Shipped" : "Delivered",
                        )
                      }
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                    >
                      {ord.status === "Delivered"
                        ? "Mark as Shipped"
                        : "Mark as Delivered"}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleCopyOrderId(ord.orderId)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors hover:bg-background hover:text-primary"
                    >
                      Copy Order ID
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleDeleteOrder(ord)}
                      className="mt-0.5 flex w-full cursor-pointer items-center border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-[#d9383a] transition-opacity hover:opacity-80"
                    >
                      Delete Order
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
      handleUpdateOrderStatus,
      handleCopyOrderId,
      handleDeleteOrder,
    ],
  );

  // Render-time pagination clamping (zero cascading effects)
  const totalRows = filteredOrders.length;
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
    features: ordersTableFeatures,
    columns,
    data: filteredOrders,
    getRowId: (row) => row.uid,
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
  const paginationItems = buildOrdersPagination(safePageIndex + 1, pageCount);

  const liveRevenueTotal = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders],
  );
  const dynamicRevenueLabel = liveRevenueTotal.toLocaleString("en-GB", {
    minimumFractionDigits: liveRevenueTotal > 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  const dynamicOrdersCount = orders.length;
  const liveReturnsCount = useMemo(
    () => orders.filter((o) => o.status === "Returned").length,
    [orders],
  );

  const activeFilterCount =
    (statusFilter !== "All" ? 1 : 0) + (paymentFilter !== "All" ? 1 : 0);

  // Allow stepping Prev/Next order inside the View Order Details drawer
  const activeOrderIndexInFiltered = useMemo(() => {
    if (!activeOrder) return -1;
    return filteredOrders.findIndex((o) => o.uid === activeOrder.uid);
  }, [activeOrder, filteredOrders]);

  const openQuickInspectTarget = () => {
    if (selectedIds.length > 0) {
      setSelectedOrderUid(selectedIds[0]);
      return;
    }
    if (currentRows.length > 0) {
      setSelectedOrderUid(currentRows[0].original.uid);
    }
  };

  return (
    <AdminShell
      activeSection="Orders"
      presetIndex={datePresetIndex}
      onPresetChange={setDatePresetIndex}
    >
      <div ref={rootRef} className="flex flex-col gap-5">
        {/* ROW 1: Top Page Action Bar ("Orders" | Export + More Actions v) */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#141820] sm:text-[24px]">
            Orders
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            {actionBanner && (
              <span className="rounded-[3px] bg-primary/10 px-3 py-1.5 font-mono text-[11.5px] font-semibold text-primary">
                {actionBanner}
              </span>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <MdOutlineFileDownload className="size-4.5" />
              <span>Export</span>
            </button>

            <div data-orders-popover className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openPopover === "moreActions"}
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === "moreActions" ? null : "moreActions",
                  )
                }
                className="inline-flex h-9.5 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#141820] transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                <span>More Actions</span>
                <MdKeyboardArrowDown
                  className={`size-4.5 transition-transform duration-150 ${
                    openPopover === "moreActions" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openPopover === "moreActions" && (
                <div
                  role="menu"
                  className="absolute top-full right-0 z-30 mt-1.5 w-52 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setManualForm(DEFAULT_MANUAL_ORDER);
                      setManualError(null);
                      setIsCreateModalOpen(true);
                      setOpenPopover(null);
                    }}
                    className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-semibold text-primary hover:bg-primary/8"
                  >
                    Create Manual Order
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleBulkDeliver}
                    className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                  >
                    Mark Selected Delivered
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setOpenPopover(null);
                      window.print();
                    }}
                    className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                  >
                    Print Packing Manifest
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleExportCsv}
                    className="mt-0.5 flex w-full cursor-pointer items-center border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-muted-foreground hover:text-primary"
                  >
                    Export Geo-Pinned CSV
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ROW 2: Unified Horizontal KPI Strip Card (Today | Total Revenue | Total Orders | Total Returns) */}
        <section
          aria-label="Orders performance strip"
          className="grid grid-cols-1 divide-y divide-[#eff2f6] rounded-[4px] border border-[#e6eaf0] bg-surface sm:grid-cols-2 lg:grid-cols-[172px_1fr_1fr_1fr] lg:divide-x lg:divide-y-0"
        >
          {/* Cell 1: Timeframe Selector ("Today") */}
          <div
            data-orders-popover
            className="relative flex items-center justify-center p-5"
          >
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openPopover === "timeframe"}
              onClick={() =>
                setOpenPopover((prev) =>
                  prev === "timeframe" ? null : "timeframe",
                )
              }
              className="group inline-flex cursor-pointer items-center gap-2.5 rounded-[3px] px-3 py-2 transition-colors hover:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              <span className="inline-flex size-6.5 items-center justify-center rounded-[3px] bg-primary text-primary-foreground shadow-2xs">
                <MdCalendarToday className="size-3.5" />
              </span>
              <span className="text-[15px] font-bold tracking-[-0.01em] text-primary">
                {timeframe}
              </span>
            </button>

            {openPopover === "timeframe" && (
              <ul
                role="listbox"
                aria-label="Select KPI timeframe"
                className="absolute top-full left-4 z-30 mt-1 w-40 rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
              >
                {ORDERS_TIMEFRAMES.map((tf) => (
                  <li key={tf}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={timeframe === tf}
                      onClick={() => {
                        setTimeframe(tf);
                        setOpenPopover(null);
                      }}
                      className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] transition-colors ${
                        timeframe === tf
                          ? "bg-primary/8 font-semibold text-primary"
                          : "text-[#141820] hover:bg-background"
                      }`}
                    >
                      {tf}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Cell 2: Total Revenue */}
          <div className="relative flex flex-col justify-between p-5 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#5c6574]">
                Total Revenue
              </span>
              <button
                type="button"
                aria-label="Total revenue info"
                onMouseEnter={() => setInfoTooltip("revenue")}
                onMouseLeave={() => setInfoTooltip(null)}
                onClick={() =>
                  setInfoTooltip((prev) =>
                    prev === "revenue" ? null : "revenue",
                  )
                }
                className="cursor-pointer text-[#6e7785] hover:text-primary"
              >
                <MdErrorOutline className="size-4.5" />
              </button>
            </div>

            {infoTooltip === "revenue" && (
              <div className="absolute top-11 right-5 z-20 max-w-[210px] rounded-[3px] bg-[#141820] px-2.5 py-1.5 text-[11px] text-white shadow-md">
                Gross settled value across Paystack, Card, and Mobile Money.
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <span className="font-mono leading-none text-[#141820] tabular-nums">
                <span className="mr-0.5 text-[22px] font-normal text-[#343b46]">
                  £
                </span>
                <span className="text-[28px] font-bold tracking-[-0.025em]">
                  {dynamicRevenueLabel}
                </span>
              </span>

              <div className="flex flex-col items-end">
                <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-none font-semibold text-primary tabular-nums">
                  <MdSignalCellularAlt className="size-3.5" />
                  <span>Live</span>
                </span>
                <span className="mt-1 text-[11.5px] text-[#6e7785]">
                  settled revenue
                </span>
              </div>
            </div>
          </div>

          {/* Cell 3: Total Orders */}
          <div className="relative flex flex-col justify-between p-5 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#5c6574]">
                Total Orders
              </span>
              <button
                type="button"
                aria-label="Total orders info"
                onMouseEnter={() => setInfoTooltip("orders")}
                onMouseLeave={() => setInfoTooltip(null)}
                onClick={() =>
                  setInfoTooltip((prev) =>
                    prev === "orders" ? null : "orders",
                  )
                }
                className="cursor-pointer text-[#6e7785] hover:text-primary"
              >
                <MdErrorOutline className="size-4.5" />
              </button>
            </div>

            {infoTooltip === "orders" && (
              <div className="absolute top-11 right-5 z-20 max-w-[210px] rounded-[3px] bg-[#141820] px-2.5 py-1.5 text-[11px] text-white shadow-md">
                Confirmed storefront checkouts in the selected window.
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <span className="font-mono text-[28px] leading-none font-bold tracking-[-0.025em] text-[#141820] tabular-nums">
                {dynamicOrdersCount.toLocaleString()}
              </span>

              <div className="flex flex-col items-end">
                <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-none font-semibold text-primary tabular-nums">
                  <MdSignalCellularAlt className="size-3.5" />
                  <span>Live</span>
                </span>
                <span className="mt-1 text-[11.5px] text-[#6e7785]">
                  total placed
                </span>
              </div>
            </div>
          </div>

          {/* Cell 4: Total Returns */}
          <div className="relative flex flex-col justify-between p-5 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#5c6574]">
                Total Returns
              </span>
              <button
                type="button"
                aria-label="Total returns info"
                onMouseEnter={() => setInfoTooltip("returns")}
                onMouseLeave={() => setInfoTooltip(null)}
                onClick={() =>
                  setInfoTooltip((prev) =>
                    prev === "returns" ? null : "returns",
                  )
                }
                className="cursor-pointer text-[#6e7785] hover:text-primary"
              >
                <MdErrorOutline className="size-4.5" />
              </button>
            </div>

            {infoTooltip === "returns" && (
              <div className="absolute top-11 right-5 z-20 max-w-[210px] rounded-[3px] bg-[#141820] px-2.5 py-1.5 text-[11px] text-white shadow-md">
                Size exchanges and 365-day return credits processed.
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <span className="font-mono text-[28px] leading-none font-bold tracking-[-0.025em] text-[#141820] tabular-nums">
                {liveReturnsCount.toLocaleString()}
              </span>

              <div className="flex flex-col items-end">
                <span className="inline-flex items-center gap-1 font-mono text-[12px] leading-none font-semibold text-[#5c6574] tabular-nums">
                  <MdSignalCellularAlt className="size-3.5" />
                  <span>Live</span>
                </span>
                <span className="mt-1 text-[11.5px] text-[#6e7785]">
                  returned orders
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ROW 3: Order Summary Subheader + Search / Sliders / Quick-Open Toolbar */}
        <div className="flex flex-col justify-between gap-3.5 pt-1 md:flex-row md:items-center">
          <div>
            <h3 className="text-[17px] font-bold tracking-[-0.015em] text-[#141820]">
              Order Summary
            </h3>
            <p className="mt-0.5 text-[12.5px] text-[#6e7785]">
              Overview of total orders, returns, and revenue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search... */}
            <div className="group flex h-10 w-full items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 transition-colors focus-within:border-primary sm:w-[235px]">
              <MdSearch className="size-4.5 shrink-0 text-[#525b68] group-focus-within:text-primary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                }}
                placeholder="Search..."
                aria-label="Search orders"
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

            {/* Filter Sliders Button */}
            <div data-orders-popover className="relative">
              <button
                type="button"
                aria-label="Filter orders"
                aria-expanded={openPopover === "filter"}
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === "filter" ? null : "filter",
                  )
                }
                className={`relative inline-flex size-10 cursor-pointer items-center justify-center rounded-[3px] border transition-colors duration-150 ${
                  activeFilterCount > 0 || openPopover === "filter"
                    ? "border-primary bg-primary/8 text-primary"
                    : "border-[#dfe4ed] bg-surface text-[#141820] hover:border-primary hover:text-primary"
                }`}
              >
                <MdTune className="size-4.5" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 inline-flex size-4 items-center justify-center rounded-[2px] bg-primary font-mono text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {openPopover === "filter" && (
                <div className="absolute top-full right-0 z-30 mt-1.5 w-72 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-4 shadow-[0_16px_36px_-10px_rgba(15,23,42,0.18)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#141820]">
                      Filter Orders
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setStatusFilter("All");
                          setPaymentFilter("All");
                        }}
                        className="cursor-pointer text-[11.5px] font-semibold text-primary hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div className="mt-3">
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Fulfillment Status
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {FULFILLMENT_FILTERS.map((st) => (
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
                          className={`h-7.5 cursor-pointer rounded-[3px] px-2.5 text-[11.5px] font-semibold transition-colors ${
                            statusFilter === st
                              ? "bg-primary text-primary-foreground"
                              : "border border-[#e3e7ef] bg-background text-[#3d4750] hover:border-primary/50"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3.5">
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Refund / Payment Method
                    </p>
                    <div className="mt-1.5 flex flex-col gap-1">
                      {PAYMENT_FILTERS.map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => {
                            setPaymentFilter(pm);
                            setPagination((prev) => ({
                              ...prev,
                              pageIndex: 0,
                            }));
                          }}
                          className={`flex cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                            paymentFilter === pm
                              ? "bg-primary/8 font-semibold text-primary"
                              : "text-[#3d4750] hover:bg-background"
                          }`}
                        >
                          <span>{pm === "All" ? "All Methods" : pm}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Diagonal Quick-Inspect Order Details + Map Button (↗) */}
            <button
              type="button"
              onClick={openQuickInspectTarget}
              aria-label="Inspect order details and delivery map"
              title="Open Order Details & MapTiler Pin"
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <MdNorthEast className="size-4.5" />
            </button>
          </div>
        </div>

        {/* ROW 4: Main Orders Table Card */}
        <section
          aria-label="Orders table"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface p-2.5 sm:p-3.5"
        >
          {/* Undo Delete Notice */}
          {lastDeleted && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-[12.5px]">
              <span className="text-[#141820]">
                Removed order{" "}
                <strong className="font-mono font-semibold">
                  {lastDeleted.orderId}
                </strong>{" "}
                ({lastDeleted.buyer}).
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

          {totalRows === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[3px] border border-dashed border-[#dfe4ed] bg-background/60 py-14 text-center">
              <p className="text-[14px] font-semibold text-[#141820]">
                No matching orders found
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Clear your search or reset active status and payment filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("All");
                  setPaymentFilter("All");
                }}
                className="mt-4 inline-flex h-8.5 cursor-pointer items-center rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] border-collapse text-left">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr
                      key={headerGroup.id}
                      className="bg-primary/[0.05] text-[12.5px] font-medium text-[#5c6574]"
                    >
                      {headerGroup.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        const sortedState = header.column.getIsSorted();
                        const isSelect = header.id === "select";
                        const isActions = header.id === "actions";

                        return (
                          <th
                            key={header.id}
                            className={`py-3 font-medium first:rounded-l-[3px] last:rounded-r-[3px] ${
                              isSelect
                                ? "w-11 pl-3.5 pr-2"
                                : isActions
                                  ? "w-12 pr-3.5 pl-2 text-right"
                                  : "px-3"
                            }`}
                          >
                            {header.isPlaceholder ? null : canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#5c6574] transition-colors hover:text-[#141820]"
                              >
                                <table.FlexRender header={header} />
                                {sortedState === "asc" ? (
                                  <MdArrowUpward className="size-3.5 text-primary" />
                                ) : sortedState === "desc" ? (
                                  <MdArrowDownward className="size-3.5 text-primary" />
                                ) : (
                                  <MdUnfoldMore className="size-4 text-[#8c95a4]" />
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

                <tbody className="divide-y divide-[#f1f3f7]">
                  {currentRows.map((row) => {
                    const isSelected = row.getIsSelected();
                    const isInspected = row.original.uid === selectedOrderUid;

                    return (
                      <tr
                        key={row.id}
                        className={`transition-colors duration-150 ${
                          isSelected || isInspected
                            ? "bg-primary/[0.04]"
                            : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f8f9fb]"
                        }`}
                      >
                        {row.getAllCells().map((cell) => {
                          const isSelect = cell.column.id === "select";
                          const isActions = cell.column.id === "actions";

                          return (
                            <td
                              key={cell.id}
                              className={`py-3.5 align-middle ${
                                isSelect
                                  ? "w-11 pl-3.5 pr-2"
                                  : isActions
                                    ? "w-12 pr-3.5 pl-2 text-right"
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
        </section>

        {/* ROW 5: External Pagination Footer ("Items per page [10 v]" | "< Previous [1] 2 3 ... 10 Next >") */}
        <div className="flex flex-col items-center justify-between gap-4 pt-0.5 sm:flex-row">
          {/* Left: Items per page [10 v] */}
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#5c6574]">
            <span>Items per page</span>
            <div data-orders-popover className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={openPopover === "pageSize"}
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === "pageSize" ? null : "pageSize",
                  )
                }
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[12.5px] font-semibold text-[#141820] transition-colors hover:border-primary/60"
              >
                <span>{pagination.pageSize}</span>
                <MdKeyboardArrowDown className="size-4 text-[#5c6574]" />
              </button>

              {openPopover === "pageSize" && (
                <ul
                  role="listbox"
                  aria-label="Items per page"
                  className="absolute bottom-full left-0 z-30 mb-1 min-w-[74px] rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.18)]"
                >
                  {PAGE_SIZE_CHOICES.map((sz) => (
                    <li key={sz}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={pagination.pageSize === sz}
                        onClick={() => {
                          table.setPagination({ pageIndex: 0, pageSize: sz });
                          setOpenPopover(null);
                        }}
                        className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1 font-mono text-[12px] transition-colors ${
                          pagination.pageSize === sz
                            ? "bg-primary/8 font-semibold text-primary"
                            : "text-[#141820] hover:bg-background"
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

          {/* Right: < Previous [1] [2] [3] [...] [10] Next > */}
          <nav
            aria-label="Orders pagination"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-[3px] px-2.5 text-[13px] font-medium text-[#5c6574] transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MdChevronLeft className="size-4.5" />
              <span>Previous</span>
            </button>

            {paginationItems.map((pg) => {
              if (pg === "ellipsis-start" || pg === "ellipsis-end") {
                return (
                  <span
                    key={pg}
                    className="inline-flex size-8.5 items-center justify-center rounded-[3px] border border-[#e6eaf0] bg-surface font-mono text-[12.5px] text-[#6e7785]"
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
                  className={`inline-flex size-8.5 cursor-pointer items-center justify-center rounded-[3px] font-mono text-[12.5px] font-semibold tabular-nums transition-colors duration-150 ${
                    isCurrent
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "border border-[#e6eaf0] bg-surface text-[#141820] hover:border-primary hover:text-primary"
                  }`}
                >
                  {pg}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-[3px] px-2.5 text-[13px] font-semibold text-[#141820] transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Next</span>
              <MdChevronRight className="size-4.5" />
            </button>
          </nav>
        </div>
      </div>

      {/* SLIDE-OVER DRAWER: VIEW ORDER DETAILS + LIVE MAPTILER PIN */}
      {activeOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order details for ${activeOrder.orderId}`}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            onClick={() => setSelectedOrderUid(null)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-dvh w-full max-w-[540px] flex-col justify-between overflow-y-auto border-l border-[#e3e7ef] bg-surface shadow-2xl">
            <div className="p-5 sm:p-6">
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-4 border-b border-[#eff2f6] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-mono text-[19px] font-bold text-[#141820]">
                      Order {activeOrder.orderId}
                    </h3>
                    <FulfillmentBadge status={activeOrder.status} />
                  </div>
                  <p className="mt-1 font-mono text-[12px] text-muted-foreground">
                    Placed {activeOrder.date} at {activeOrder.placedAtTime}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Step Previous / Next Order to inspect pins rapidly */}
                  <button
                    type="button"
                    disabled={activeOrderIndexInFiltered <= 0}
                    onClick={() => {
                      if (activeOrderIndexInFiltered > 0) {
                        setSelectedOrderUid(
                          filteredOrders[activeOrderIndexInFiltered - 1].uid,
                        );
                      }
                    }}
                    aria-label="Previous order"
                    title="Previous order"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MdChevronLeft className="size-4.5" />
                  </button>
                  <button
                    type="button"
                    disabled={
                      activeOrderIndexInFiltered === -1 ||
                      activeOrderIndexInFiltered >= filteredOrders.length - 1
                    }
                    onClick={() => {
                      if (
                        activeOrderIndexInFiltered >= 0 &&
                        activeOrderIndexInFiltered < filteredOrders.length - 1
                      ) {
                        setSelectedOrderUid(
                          filteredOrders[activeOrderIndexInFiltered + 1].uid,
                        );
                      }
                    }}
                    aria-label="Next order"
                    title="Next order"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <MdChevronRight className="size-4.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedOrderUid(null)}
                    aria-label="Close order details"
                    className="ml-1 inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <MdClose className="size-5" />
                  </button>
                </div>
              </div>

              {/* MAPTILER SELECTED CUSTOMER LOCATION SECTION */}
              <div className="mt-5">
                <OrderLocationMap
                  pin={activeOrder.deliveryPin}
                  buyerName={activeOrder.buyer}
                />

                {/* Street Address & Courier Landmark Card */}
                <div className="mt-3 rounded-[4px] border border-[#e6eaf0] bg-[#f8f9fb] p-3.5 text-[12.5px]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#141820]">
                        {activeOrder.deliveryPin.address}
                      </p>
                      <p className="text-[#4a5260]">
                        {activeOrder.deliveryPin.city},{" "}
                        {activeOrder.deliveryPin.region} &middot;{" "}
                        {activeOrder.deliveryPin.country}
                      </p>
                    </div>
                    <span className="rounded-[2px] border border-[#dfe4ed] bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-[#343b46]">
                      {activeOrder.deliveryPin.postalCode}
                    </span>
                  </div>

                  <p className="mt-2 border-t border-[#e8ecf2] pt-2 text-[12px] text-muted-foreground">
                    <strong className="font-semibold text-[#343b46]">
                      Delivery Note:
                    </strong>{" "}
                    {activeOrder.deliveryPin.landmarkNote}
                  </p>
                </div>
              </div>

              {/* Customer & Payment Details */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-[4px] border border-[#e6eaf0] p-3.5">
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-[#eeeeef] ring-1 ring-black/[0.07]">
                    <Image
                      src={activeOrder.buyerAvatar}
                      alt={activeOrder.buyer}
                      width={80}
                      height={80}
                      sizes="40px"
                      className="h-full w-full object-cover object-[50%_15%]"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[#141820]">
                      {activeOrder.buyer}
                    </p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {activeOrder.buyerEmail}
                    </p>
                    <p className="font-mono text-[11px] text-[#4a5260]">
                      {activeOrder.buyerPhone}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] p-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        Payment / Settlement
                      </p>
                      <span className="rounded-[2px] bg-[#e6f7ee] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#15803d]">
                        {activeOrder.paymentStatus || "Paid"}
                      </span>
                    </div>
                    <p className="mt-1 text-[13.5px] font-semibold text-[#141820]">
                      {activeOrder.paymentMethod}
                    </p>
                    {activeOrder.paystackReference && (
                      <p className="mt-1 truncate font-mono text-[11px] text-[#4a5260]">
                        {activeOrder.paystackReference}
                      </p>
                    )}
                  </div>
                  
                </div>
              </div>

              {/* Fulfillment / Order Tracking Status Switcher */}
              <div className="mt-5">
                <p className="text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Update Order Tracking Timeline
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      "Order Placed",
                      "Picked",
                      "Packed",
                      "Shipped",
                      "Delivered",
                      "Returned",
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        handleUpdateOrderStatus(activeOrder.uid, st)
                      }
                      className={`h-8.5 cursor-pointer rounded-[3px] px-2.5 text-[12px] font-semibold transition-colors ${
                        activeOrder.status === st
                          ? "bg-primary text-primary-foreground"
                          : "border border-[#dfe4ed] bg-surface text-[#3d4750] hover:border-primary hover:text-primary"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ordered Garments Breakdown */}
              <div className="mt-5">
                <p className="text-[11.5px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Ordered Handloom Pieces ({activeOrder.items.length})
                </p>

                <ul className="mt-2 divide-y divide-[#eff2f6] rounded-[4px] border border-[#e6eaf0]">
                  {activeOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="flex items-center justify-between gap-3 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-[3px] border border-[#e5e9f0] bg-[#eeeeef]">
                          <Image
                            src={item.image}
                            alt={item.title}
                            width={96}
                            height={96}
                            sizes="48px"
                            className="h-full w-full object-cover object-center"
                          />
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/shop/${item.productId}`}
                            className="block truncate text-[13px] font-semibold text-[#141820] hover:text-primary"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">
                            Size {item.size} &middot; Qty {item.quantity}
                          </p>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
                        {formatGbp(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-3 space-y-1.5 rounded-[4px] bg-[#f8f9fb] p-3.5 text-[12.5px]">
                  <div className="flex items-center justify-between text-[#5c6574]">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatGbp(activeOrder.total - activeOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#5c6574]">
                    <span>Courier Dispatch</span>
                    <span className="font-mono tabular-nums">
                      {formatGbp(activeOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#e6eaf0] pt-2 text-[14px] font-bold text-[#141820]">
                    <span>Total Paid</span>
                    <span className="font-mono text-primary tabular-nums">
                      {formatGbp(activeOrder.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer */}
            <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[#eff2f6] bg-surface px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => handleDeleteOrder(activeOrder)}
                className="cursor-pointer text-[12.5px] font-semibold text-[#d9383a] hover:underline"
              >
                Delete Order
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrderUid(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
              >
                Done
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* CREATE MANUAL ORDER MODAL */}
      {isCreateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create Manual Order"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setIsCreateModalOpen(false)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <form
            onSubmit={handleManualOrderSubmit}
            className="relative z-10 w-full max-w-lg rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#eff2f6] pb-3.5">
              <div>
                <h3 className="text-[18px] font-semibold text-[#141820]">
                  Create Manual Order
                </h3>
                <p className="text-[12px] text-muted-foreground">
                  Record an atelier or WhatsApp order with pinned GPS delivery
                  coordinates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <MdClose className="size-5" />
              </button>
            </div>

            {manualError && (
              <p className="mt-3 rounded-[3px] bg-[#fee2e2] px-3 py-2 text-[12px] font-medium text-[#c83232]">
                {manualError}
              </p>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ord-buyer"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Buyer Full Name
                </label>
                <input
                  id="ord-buyer"
                  type="text"
                  value={manualForm.buyer}
                  onChange={(e) =>
                    setManualForm((prev) => ({
                      ...prev,
                      buyer: e.target.value,
                    }))
                  }
                  placeholder="e.g. Kofi Agyemang"
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ord-email"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Buyer Email
                </label>
                <input
                  id="ord-email"
                  type="email"
                  value={manualForm.buyerEmail}
                  onChange={(e) =>
                    setManualForm((prev) => ({
                      ...prev,
                      buyerEmail: e.target.value,
                    }))
                  }
                  placeholder="kofi@example.com"
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ord-product"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Garment / Collection
                </label>
                <select
                  id="ord-product"
                  value={manualForm.productId}
                  onChange={(e) =>
                    setManualForm((prev) => ({
                      ...prev,
                      productId: e.target.value,
                    }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[13px] focus:border-primary focus:outline-none"
                >
                  {CATALOG_PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.price})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="ord-qty"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Qty
                  </label>
                  <input
                    id="ord-qty"
                    type="number"
                    min="1"
                    value={manualForm.quantity}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        quantity: e.target.value,
                      }))
                    }
                    className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[13px] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ord-pay"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Method
                  </label>
                  <select
                    id="ord-pay"
                    value={manualForm.paymentMethod}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        paymentMethod: e.target.value as OrderPaymentMethod,
                      }))
                    }
                    className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2 text-[12px] focus:border-primary focus:outline-none"
                  >
                    {PAYMENT_FILTERS.filter((p) => p !== "All").map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="ord-addr"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  Pinned Street Address
                </label>
                <input
                  id="ord-addr"
                  type="text"
                  value={manualForm.address}
                  onChange={(e) =>
                    setManualForm((prev) => ({
                      ...prev,
                      address: e.target.value,
                    }))
                  }
                  className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="ord-city"
                  className="block text-[12px] font-semibold text-[#141820]"
                >
                  City &amp; Country
                </label>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    id="ord-city"
                    type="text"
                    value={manualForm.city}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    placeholder="City"
                    className="h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[13px] focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={manualForm.country}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        country: e.target.value,
                      }))
                    }
                    placeholder="Country"
                    aria-label="Country"
                    className="h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[13px] focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[12px] font-semibold text-[#141820]">
                  Pinned GPS (Lat / Lng)
                </span>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={manualForm.lat}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        lat: e.target.value,
                      }))
                    }
                    aria-label="Latitude"
                    className="h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12px] focus:border-primary focus:outline-none"
                  />
                  <input
                    type="text"
                    value={manualForm.lng}
                    onChange={(e) =>
                      setManualForm((prev) => ({
                        ...prev,
                        lng: e.target.value,
                      }))
                    }
                    aria-label="Longitude"
                    className="h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12px] focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] hover:border-[#141820]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
              >
                Create &amp; View Pin
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Confirmation Modal (Status Change / Delete Order — Zero shadcn) */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-confirm-modal-title"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            onClick={() => {
              if (!isConfirmBusy) setPendingConfirm(null);
            }}
            className="fixed inset-0 bg-[#141820]/45 backdrop-blur-[2px]"
          />

          <div className="relative z-10 w-full max-w-[440px] rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-[0_24px_60px_-14px_rgba(15,23,42,0.32)]">
            <h2
              id="order-confirm-modal-title"
              className="font-serif text-[24px] leading-tight text-[#141820]"
            >
              {pendingConfirm.kind === "delete"
                ? "Delete this order?"
                : "Update order tracking status?"}
            </h2>

            {pendingConfirm.kind === "delete" ? (
              <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#5c6574]">
                You are about to permanently remove order{" "}
                <strong className="font-mono text-[#141820]">
                  {pendingConfirm.order.orderId}
                </strong>{" "}
                placed by{" "}
                <strong className="text-[#141820]">
                  {pendingConfirm.order.buyer}
                </strong>
                . This action cannot be undone.
              </p>
            ) : (
              <div className="mt-3 text-[13.5px] leading-relaxed text-[#5c6574]">
                <p>
                  Move order{" "}
                  <strong className="font-mono text-[#141820]">
                    {pendingConfirm.order.orderId}
                  </strong>{" "}
                  from{" "}
                  <strong className="text-[#141820]">
                    {pendingConfirm.order.status}
                  </strong>{" "}
                  to{" "}
                  <strong className="text-primary">
                    {pendingConfirm.nextStatus}
                  </strong>
                  ?
                </p>
                {pendingConfirm.nextStatus === "Delivered" && (
                  <p className="mt-2.5 rounded-[3px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-[12px] text-[#15803d]">
                    You can view delivered orders anytime under the{" "}
                    <strong>Delivered</strong> or <strong>All</strong> filter.
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                disabled={isConfirmBusy}
                onClick={() => setPendingConfirm(null)}
                className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] transition-colors hover:border-[#141820] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirmBusy}
                onClick={() => void handleConfirmAction()}
                className={`inline-flex h-9.5 cursor-pointer items-center rounded-[3px] px-4 text-[12.5px] font-semibold text-white transition-colors disabled:opacity-60 ${
                  pendingConfirm.kind === "delete"
                    ? "bg-[#c83232] hover:bg-[#a92626]"
                    : "bg-primary hover:bg-[#054aa3]"
                }`}
              >
                {isConfirmBusy
                  ? "Saving..."
                  : pendingConfirm.kind === "delete"
                    ? "Delete Order"
                    : "Confirm Update"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
