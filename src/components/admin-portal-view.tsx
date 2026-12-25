"use client";

import dynamic from "next/dynamic";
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
  MdCheckCircle,
  MdChevronRight,
  MdKeyboardArrowDown,
  MdOutlineGroup,
  MdOutlineInventory2,
  MdOutlineMonetizationOn,
  MdOutlineShoppingBag,
} from "react-icons/md";
import {
  AdminShell,
  matchesAdminDateRange,
  type AdminSection,
} from "@/components/admin-shell";
import {
  getVerifiedAdminOrdersServerSnapshot,
  loadVerifiedAdminOrders,
  subscribeVerifiedAdminOrders,
} from "@/data/admin-orders";

const SalesOverviewChart = dynamic(
  () =>
    import("@/components/admin-charts").then((mod) => mod.SalesOverviewChart),
  {
    ssr: false,
    loading: () => (
      <div className="h-[240px] w-full rounded-[3px] bg-background/70" />
    ),
  },
);

const CustomerSegmentsDonut = dynamic(
  () =>
    import("@/components/admin-charts").then(
      (mod) => mod.CustomerSegmentsDonut,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto h-[196px] w-[196px] rounded-full bg-background/70" />
    ),
  },
);

type ChartGranularity = "Daily" | "Weekly" | "Monthly";

type DisplayOrderStatus =
  | "Order Placed"
  | "Picked"
  | "Packed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Returned";

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    "Order Placed": "bg-[#f1f5f9] text-[#334155]",
    Picked: "bg-[#fef3c7] text-[#b45309]",
    Packed: "bg-[#ede9fe] text-[#6d28d9]",
    Delivered: "bg-[#e8f8f0] text-[#188656]",
    Processing: "bg-primary/10 text-primary",
    Shipped: "bg-[#e7f1ff] text-[#0656be]",
    Returned: "bg-[#fee2e2] text-[#c83232]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2.5 py-1 text-[11.5px] leading-none font-semibold ${styles[status] || "bg-primary/10 text-primary"}`}
    >
      {status}
    </span>
  );
}

interface ParsedOrderLineItem {
  productId?: string;
  title?: string;
  image?: string;
  quantity?: number;
  unitPrice?: number;
}

interface DashboardLiveOrderRow {
  id: string;
  customer: string;
  email: string;
  avatar: string;
  date: string;
  createdAtIso: string;
  amount: string;
  numericTotal: number;
  itemsCount: number;
  items: ParsedOrderLineItem[];
  status: DisplayOrderStatus;
  paystackReference?: string;
  paymentChannel?: string;
}

interface LiveProductSummary {
  id: string;
  slug: string;
  title: string;
  primaryImageUrl: string;
  price: number;
  stock: number;
  status: string;
}

interface LiveCustomerSummary {
  id: string;
  email: string;
  ordersCount: number;
}

function normalizeStatus(raw: string): DisplayOrderStatus {
  if (
    raw === "Order Placed" ||
    raw === "Picked" ||
    raw === "Packed" ||
    raw === "Shipped" ||
    raw === "Delivered" ||
    raw === "Returned" ||
    raw === "Processing"
  ) {
    return raw;
  }
  return "Order Placed";
}

function formatGbp(amount: number): string {
  return `£${amount.toLocaleString("en-GB", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function AdminPortalView() {
  const [activeSection, setActiveSection] = useState<AdminSection>("Overview");
  const [presetIndex, setPresetIndex] = useState(0);
  const [granularity, setGranularity] = useState<ChartGranularity>("Daily");
  const [isGranularityOpen, setIsGranularityOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState<"All" | DisplayOrderStatus>(
    "All",
  );

  const verifiedLocalOrders = useSyncExternalStore(
    subscribeVerifiedAdminOrders,
    loadVerifiedAdminOrders,
    getVerifiedAdminOrdersServerSnapshot,
  );
  const [serverLiveOrders, setServerLiveOrders] = useState<
    DashboardLiveOrderRow[]
  >([]);
  const [recordedPaymentsCount, setRecordedPaymentsCount] = useState<number>(0);
  const [liveProducts, setLiveProducts] = useState<LiveProductSummary[]>([]);
  const [liveCustomers, setLiveCustomers] = useState<LiveCustomerSummary[]>([]);

  const granularityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    void Promise.all([
      fetch("/api/orders", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/products", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/customers", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([ordersPayload, productsPayload, customersPayload]) => {
      if (cancelled) return;

      const ordData = ordersPayload as {
        available?: boolean;
        orders?: Array<{
          id: string;
          orderNumber: string;
          customerName: string;
          customerEmail: string;
          itemsJson: string;
          total: number;
          paymentMethod: string;
          paystackReference?: string | null;
          paymentStatus: string;
          status: string;
          createdAt: string;
        }>;
        payments?: Array<{ status: string }>;
      } | null;

      if (ordData?.available && Array.isArray(ordData.orders)) {
        if (Array.isArray(ordData.payments)) {
          setRecordedPaymentsCount(
            ordData.payments.filter((p) => p.status === "Paid").length,
          );
        }

        const mapped: DashboardLiveOrderRow[] = ordData.orders
          .filter((row) => row.paymentStatus === "Paid")
          .map((row) => {
            let items: ParsedOrderLineItem[] = [];
            let firstImg = "/imgs/products/p-3.jpg";
            try {
              const parsed = JSON.parse(row.itemsJson) as ParsedOrderLineItem[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                items = parsed;
                if (parsed[0].image) firstImg = parsed[0].image;
              }
            } catch {
              // Keep empty list
            }

            const itemsCount =
              items.length > 0
                ? items.reduce((sum, li) => sum + (li.quantity || 1), 0)
                : 1;

            const dt = new Date(row.createdAt);
            const formattedDate = !Number.isNaN(dt.getTime())
              ? dt.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Today";

            return {
              id: row.orderNumber.startsWith("#")
                ? row.orderNumber
                : `#${row.orderNumber}`,
              customer: row.customerName,
              email: row.customerEmail,
              avatar: firstImg,
              date: formattedDate,
              createdAtIso: row.createdAt,
              amount: `£${Number(row.total).toFixed(2)}`,
              numericTotal: Number(row.total),
              itemsCount,
              items,
              status: normalizeStatus(row.status),
              paystackReference: row.paystackReference || undefined,
              paymentChannel: row.paymentMethod,
            };
          });

        setServerLiveOrders(mapped);
      }

      const prodData = productsPayload as {
        products?: Array<{
          id: string;
          slug: string;
          title: string;
          primaryImageUrl: string;
          price: number;
          stock: number;
          status: string;
        }>;
      } | null;

      if (Array.isArray(prodData?.products)) {
        setLiveProducts(prodData.products);
      }

      const custData = customersPayload as {
        customers?: Array<{
          id: string;
          email: string;
          ordersCount?: number;
        }>;
      } | null;

      if (Array.isArray(custData?.customers)) {
        setLiveCustomers(
          custData.customers.map((c) => ({
            id: c.id,
            email: c.email,
            ordersCount: Number(c.ordersCount || 0),
          })),
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isGranularityOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        granularityRef.current &&
        !granularityRef.current.contains(event.target as Node)
      ) {
        setIsGranularityOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsGranularityOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isGranularityOpen]);

  // Combine server-recorded paid orders + same-origin verified orders (no fake sample orders)
  const allLiveOrders = useMemo<DashboardLiveOrderRow[]>(() => {
    const seen = new Set<string>();
    const combined: DashboardLiveOrderRow[] = [];

    for (const srv of serverLiveOrders) {
      const key = srv.id.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(srv);
      }
    }

    for (const loc of verifiedLocalOrders) {
      const key = loc.orderId.toUpperCase();
      if (!seen.has(key)) {
        seen.add(key);
        const count = loc.items.reduce((s, li) => s + li.quantity, 0);
        const dt = loc.paidAt ? new Date(loc.paidAt) : new Date();
        const formattedDate = !Number.isNaN(dt.getTime())
          ? dt.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : loc.date;
        combined.push({
          id: loc.orderId.startsWith("#") ? loc.orderId : `#${loc.orderId}`,
          customer: loc.buyer,
          email: loc.buyerEmail,
          avatar: loc.buyerAvatar || "/imgs/products/p-3.jpg",
          date: formattedDate,
          createdAtIso: loc.paidAt || new Date().toISOString(),
          amount: `£${loc.total.toFixed(2)}`,
          numericTotal: loc.total,
          itemsCount: count,
          items: loc.items.map((item) => ({
            productId: item.productId,
            title: item.title,
            image: item.image,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
          status: normalizeStatus(loc.status),
          paystackReference: loc.paystackReference,
          paymentChannel: loc.paymentMethod,
        });
      }
    }

    return combined.filter((order) =>
      matchesAdminDateRange(order.createdAtIso, presetIndex),
    );
  }, [serverLiveOrders, verifiedLocalOrders, presetIndex]);

  const totalRevenue = useMemo(
    () => allLiveOrders.reduce((sum, o) => sum + o.numericTotal, 0),
    [allLiveOrders],
  );

  const uniqueCustomerEmails = useMemo(() => {
    const orderCountsByEmail = new Map<string, number>();
    for (const c of liveCustomers) {
      const email = c.email.trim().toLowerCase();
      if (!email) continue;
      orderCountsByEmail.set(
        email,
        Math.max(orderCountsByEmail.get(email) ?? 0, c.ordersCount),
      );
    }
    for (const o of allLiveOrders) {
      const email = o.email.trim().toLowerCase();
      if (!email) continue;
      orderCountsByEmail.set(email, (orderCountsByEmail.get(email) ?? 0) + 1);
    }
    return orderCountsByEmail;
  }, [liveCustomers, allLiveOrders]);

  const totalCustomersCount = uniqueCustomerEmails.size;
  const activeProductsCount = useMemo(
    () => liveProducts.filter((p) => p.status !== "Non Active").length,
    [liveProducts],
  );

  // Real Customer Segments derived from actual order counts
  const customerSegments = useMemo(() => {
    if (totalCustomersCount === 0) {
      return [
        { name: "New Customers", share: 0, color: "#239b6c" },
        { name: "Returning Customers", share: 0, color: "#0656be" },
        { name: "Loyal Customers", share: 0, color: "#e5b53a" },
      ];
    }

    let newCount = 0;
    let returningCount = 0;
    let loyalCount = 0;

    for (const count of uniqueCustomerEmails.values()) {
      if (count >= 3) loyalCount += 1;
      else if (count === 2) returningCount += 1;
      else newCount += 1;
    }

    const toPct = (n: number) => Math.round((n / totalCustomersCount) * 100);
    return [
      { name: "New Customers", share: toPct(newCount), color: "#239b6c" },
      {
        name: "Returning Customers",
        share: toPct(returningCount),
        color: "#0656be",
      },
      { name: "Loyal Customers", share: toPct(loyalCount), color: "#e5b53a" },
    ];
  }, [uniqueCustomerEmails, totalCustomersCount]);

  // Real Sales Overview Chart built from actual orders
  const chartConfig = useMemo(() => {
    const bucketMap = new Map<string, { label: string; fullDate: string; revenue: number }>();

    for (const order of allLiveOrders) {
      const dt = new Date(order.createdAtIso);
      const validDt = !Number.isNaN(dt.getTime()) ? dt : new Date();

      let key = "";
      let label = "";
      let fullDate = "";

      if (granularity === "Monthly") {
        key = `${validDt.getFullYear()}-${String(validDt.getMonth() + 1).padStart(2, "0")}`;
        label = validDt.toLocaleDateString("en-US", { month: "short" });
        fullDate = validDt.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });
      } else if (granularity === "Weekly") {
        const weekStart = new Date(validDt);
        weekStart.setDate(validDt.getDate() - validDt.getDay());
        key = weekStart.toISOString().slice(0, 10);
        label = weekStart.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        fullDate = `Week of ${label}`;
      } else {
        key = validDt.toISOString().slice(0, 10);
        label = validDt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        fullDate = label;
      }

      const existing = bucketMap.get(key);
      if (existing) {
        existing.revenue = Number((existing.revenue + order.numericTotal).toFixed(2));
      } else {
        bucketMap.set(key, {
          label,
          fullDate,
          revenue: Number(order.numericTotal.toFixed(2)),
        });
      }
    }

    const sortedPoints = Array.from(bucketMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);

    if (sortedPoints.length === 0) {
      const todayLabel = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      return {
        data: [{ label: todayLabel, fullDate: todayLabel, revenue: 0 }],
        maxTick: 1000,
      };
    }

    const maxRev = Math.max(...sortedPoints.map((p) => p.revenue), 100);
    return {
      data: sortedPoints,
      maxTick: Math.ceil((maxRev * 1.25) / 100) * 100,
    };
  }, [allLiveOrders, granularity]);

  // Real Inventory Alerts: lowest stock items from live products
  const inventoryAlerts = useMemo(() => {
    return [...liveProducts]
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        image: p.primaryImageUrl || "/imgs/products/p-3.jpg",
        remaining: p.stock,
        statusText:
          p.stock === 0
            ? "Out of stock"
            : p.stock <= 15
              ? "Stock running low"
              : "In stock",
      }));
  }, [liveProducts]);

  // Real Top Products: aggregate live order sales + live product catalog
  const topProducts = useMemo(() => {
    const soldMap = new Map<string, { qty: number; rev: number }>();

    for (const order of allLiveOrders) {
      for (const item of order.items) {
        const key = (item.productId || item.title || "").toLowerCase();
        if (!key) continue;
        const qty = Math.max(1, item.quantity || 1);
        const rev = Number(item.unitPrice || 0) * qty;
        const existing = soldMap.get(key);
        if (existing) {
          existing.qty += qty;
          existing.rev += rev;
        } else {
          soldMap.set(key, { qty, rev });
        }
      }
    }

    return [...liveProducts]
      .map((p) => {
        const stats =
          soldMap.get(p.slug.toLowerCase()) ||
          soldMap.get(p.id.toLowerCase()) ||
          soldMap.get(p.title.toLowerCase()) || { qty: 0, rev: 0 };
        return {
          ...p,
          soldQty: stats.qty,
          soldRevenue: stats.rev,
        };
      })
      .sort((a, b) => {
        if (b.soldRevenue !== a.soldRevenue) return b.soldRevenue - a.soldRevenue;
        if (b.soldQty !== a.soldQty) return b.soldQty - a.soldQty;
        return b.price - a.price;
      })
      .slice(0, 5);
  }, [liveProducts, allLiveOrders]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "All") return allLiveOrders;
    return allLiveOrders.filter((o) => o.status === orderFilter);
  }, [orderFilter, allLiveOrders]);

  return (
    <AdminShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      presetIndex={presetIndex}
      onPresetChange={setPresetIndex}
    >
      {activeSection === "Overview" && (
        <>
          {/* ROW 1: 4 Live KPI Metric Cards */}
          <section
            aria-label="Key performance metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {/* KPI 1: Total Revenue */}
            <div className="flex items-start gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[3px] bg-[#188656]/10 text-[#188656]">
                <MdOutlineMonetizationOn className="size-[22px]" />
              </span>
              <div className="flex flex-col">
                <span className="text-[12.5px] font-medium text-[#5c6574]">
                  Total Revenue
                </span>
                <span className="mt-1 font-mono text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                  {formatGbp(totalRevenue)}
                </span>
                <span className="mt-1 text-[11.5px] text-muted-foreground">
                  {allLiveOrders.length === 0
                    ? "No paid orders yet"
                    : `From ${allLiveOrders.length} paid ${allLiveOrders.length === 1 ? "order" : "orders"}`}
                </span>
              </div>
            </div>

            {/* KPI 2: Orders */}
            <div className="flex items-start gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
                <MdOutlineShoppingBag className="size-[21px]" />
              </span>
              <div className="flex flex-col">
                <span className="text-[12.5px] font-medium text-[#5c6574]">
                  Orders
                </span>
                <span className="mt-1 font-mono text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                  {allLiveOrders.length.toLocaleString("en-GB")}
                </span>
                <span className="mt-1 text-[11.5px] text-muted-foreground">
                  {recordedPaymentsCount > 0
                    ? `${recordedPaymentsCount} Paystack settlements`
                    : "Live orders in ledger"}
                </span>
              </div>
            </div>

            {/* KPI 3: Customers */}
            <div className="flex items-start gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[3px] bg-[#239b6c]/10 text-[#239b6c]">
                <MdOutlineGroup className="size-[21px]" />
              </span>
              <div className="flex flex-col">
                <span className="text-[12.5px] font-medium text-[#5c6574]">
                  Customers
                </span>
                <span className="mt-1 font-mono text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                  {totalCustomersCount.toLocaleString("en-GB")}
                </span>
                <span className="mt-1 text-[11.5px] text-muted-foreground">
                  Unique buyer accounts
                </span>
              </div>
            </div>

            {/* KPI 4: Active Products */}
            <div className="flex items-start gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[3px] bg-[#6e4aff]/10 text-[#6e4aff]">
                <MdOutlineInventory2 className="size-[21px]" />
              </span>
              <div className="flex flex-col">
                <span className="text-[12.5px] font-medium text-[#5c6574]">
                  Active Products
                </span>
                <span className="mt-1 font-mono text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                  {activeProductsCount.toLocaleString("en-GB")}
                </span>
                <span className="mt-1 text-[11.5px] text-muted-foreground">
                  {liveProducts.length} total in catalog
                </span>
              </div>
            </div>
          </section>

          {/* ROW 2: Sales Overview Chart + Inventory Alerts */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_330px]">
            {/* Sales Overview */}
            <section
              aria-label="Sales overview chart"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                  Sales Overview
                </h2>

                <div ref={granularityRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={isGranularityOpen}
                    onClick={() => setIsGranularityOpen((prev) => !prev)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12px] font-medium text-[#2b313b] transition-colors duration-150 hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    <span>{granularity}</span>
                    <MdKeyboardArrowDown className="size-4 text-muted-foreground" />
                  </button>

                  {isGranularityOpen && (
                    <ul
                      role="listbox"
                      aria-label="Chart interval"
                      className="absolute top-full right-0 z-30 mt-1 min-w-[110px] origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.16)]"
                    >
                      {(["Daily", "Weekly", "Monthly"] as const).map((opt) => (
                        <li key={opt}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={granularity === opt}
                            onClick={() => {
                              setGranularity(opt);
                              setIsGranularityOpen(false);
                            }}
                            className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                              granularity === opt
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
              </div>

              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[26px] font-bold tracking-[-0.025em] text-[#141820] tabular-nums">
                  {formatGbp(totalRevenue)}
                </span>
                <span className="text-[12px] text-muted-foreground">
                  {allLiveOrders.length === 0
                    ? "Revenue updates automatically as Paystack orders settle."
                    : `Live total across ${allLiveOrders.length} paid ${allLiveOrders.length === 1 ? "order" : "orders"}`}
                </span>
              </div>

              <div className="mt-4">
                <SalesOverviewChart
                  data={chartConfig.data}
                  maxTick={chartConfig.maxTick}
                />
              </div>
            </section>

            {/* Inventory Alerts (Live from /api/products) */}
            <section
              aria-label="Inventory alerts"
              className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                  Inventory Alerts
                </h2>

                {inventoryAlerts.length === 0 ? (
                  <p className="mt-6 text-[13px] text-muted-foreground">
                    No products found in the database yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#eff2f6]">
                    {inventoryAlerts.map((alert) => (
                      <li
                        key={alert.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-1"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="relative size-12 shrink-0 overflow-hidden rounded-[3px] bg-[#eeeeef]">
                            <Image
                              src={alert.image}
                              alt={alert.title}
                              width={96}
                              height={96}
                              sizes="48px"
                              className="h-full w-full object-cover object-center"
                            />
                          </span>
                          <div className="flex min-w-0 flex-col">
                            <Link
                              href={`/admin/products/${alert.slug}/edit`}
                              className="truncate text-[13px] font-semibold text-[#141820] hover:text-primary"
                            >
                              {alert.title}
                            </Link>
                            <span className="mt-0.5 text-[11.5px] text-muted-foreground">
                              {alert.statusText}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 font-mono text-[12px] font-semibold tabular-nums ${
                            alert.remaining <= 15
                              ? "text-[#d48817]"
                              : "text-[#15803d]"
                          }`}
                        >
                          {alert.remaining} left
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Link
                href="/admin/products"
                className="mt-2 flex w-full items-center justify-between border-t border-[#eff2f6] pt-3.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors duration-150 hover:text-primary"
              >
                <span>View all products</span>
                <MdChevronRight className="size-4.5 text-muted-foreground" />
              </Link>
            </section>
          </div>

          {/* ROW 3: Recent Orders Table + Customer Segments Donut */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_330px]">
            {/* Recent Orders (100% Live) */}
            <section
              aria-label="Recent orders"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                    Recent Orders
                  </h2>
                  
                </div>

                <Link
                  href="/admin/orders"
                  className="inline-flex h-8 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12px] font-medium text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary"
                >
                  View all
                </Link>
              </div>

              {allLiveOrders.length === 0 ? (
                <div className="mt-6 rounded-[4px] border border-dashed border-[#dfe4ed] bg-background/40 px-6 py-12 text-center">
                  <p className="text-[14px] font-semibold text-[#141820]">
                    No orders placed yet
                  </p>
                  <p className="mt-1 text-[12.5px] text-muted-foreground">
                    Verified customer orders and Paystack settlements will
                    appear here in real time.
                  </p>
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[560px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#eff2f6] text-[12px] font-medium text-muted-foreground">
                        <th className="pb-3 font-medium">Order ID</th>
                        <th className="pb-3 font-medium">Customer</th>
                        <th className="pb-3 font-medium">Date</th>
                        <th className="pb-3 font-medium">Amount</th>
                        <th className="pb-3 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#eff2f6] text-[13px]">
                      {allLiveOrders.slice(0, 5).map((order) => (
                        <tr
                          key={order.id}
                          className="transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background/60"
                        >
                          <td className="py-3.5 pr-3">
                            <div className="flex flex-col">
                              <span className="font-mono text-[12.5px] font-semibold text-[#141820]">
                                {order.id}
                              </span>
                              {order.paystackReference && (
                                <span className="mt-0.5 font-mono text-[10px] font-semibold text-[#15803d]">
                                  Paid &bull; {order.paystackReference}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 pr-3">
                            <div className="flex items-center gap-2.5">
                              <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-[#eeeeef]">
                                <Image
                                  src={order.avatar}
                                  alt={order.customer}
                                  width={56}
                                  height={56}
                                  sizes="28px"
                                  unoptimized={
                                    order.avatar.startsWith("blob:") ||
                                    order.avatar.startsWith("/api/media/")
                                  }
                                  className="h-full w-full object-cover object-[50%_15%]"
                                />
                              </span>
                              <span className="font-medium text-[#181d25]">
                                {order.customer}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 pr-3 text-[12.5px] text-muted-foreground">
                            {order.date}
                          </td>
                          <td className="py-3.5 pr-3 font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
                            {order.amount}
                          </td>
                          <td className="py-3.5">
                            <StatusBadge status={order.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Customer Segments Donut (Live) */}
            <section
              aria-label="Customer segments"
              className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                Customer Segments
              </h2>

              <div className="my-3">
                <CustomerSegmentsDonut
                  totalLabel={totalCustomersCount.toLocaleString("en-GB")}
                />
              </div>

              <ul className="flex flex-col gap-2.5 pt-1 text-[12.5px]">
                {customerSegments.map((segment) => (
                  <li
                    key={segment.name}
                    className="flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2.5 text-[#3d4750]">
                      <span
                        style={{ backgroundColor: segment.color }}
                        className="size-2.5 shrink-0 rounded-full"
                      />
                      <span>{segment.name}</span>
                    </span>
                    <span className="font-mono font-semibold text-[#141820] tabular-nums">
                      {segment.share}%
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* ROW 4: Top Products 5-Card Grid (Live from /api/products + orders) */}
          <section
            aria-label="Top performing products"
            className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                Top Products
              </h2>

              <Link
                href="/admin/products"
                className="inline-flex h-8 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12px] font-medium text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary"
              >
                View all products
              </Link>
            </div>

            {topProducts.length === 0 ? (
              <p className="mt-4 text-[13px] text-muted-foreground">
                No products found in the database yet.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {topProducts.map((product) => (
                  <Link
                    key={product.id}
                    href={`/shop/${product.slug}`}
                    className="group flex flex-col"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#eeeeef]">
                      <Image
                        src={product.primaryImageUrl || "/imgs/products/p-3.jpg"}
                        alt={product.title}
                        width={320}
                        height={320}
                        sizes="(max-width: 640px) 44vw, (max-width: 1024px) 30vw, 200px"
                        className="h-full w-full object-cover object-center transition-transform duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.03]"
                      />
                    </div>

                    <h3 className="mt-2.5 line-clamp-1 text-[13px] font-semibold text-[#141820] transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-primary">
                      {product.title}
                    </h3>

                    <span className="mt-0.5 font-mono text-[11.5px] text-muted-foreground">
                      {product.soldQty} sold
                    </span>

                    <span className="mt-1.5 font-mono text-[13.5px] font-bold text-primary tabular-nums">
                      {product.soldRevenue > 0
                        ? formatGbp(product.soldRevenue)
                        : formatGbp(product.price)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* SUB-VIEW: ORDERS MANAGEMENT */}
      {activeSection === "Orders" && (
        <section className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-[17px] font-semibold text-[#141820]">
                All Storefront Orders
              </h2>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                Manage fulfillment, courier tracking, and Paystack settlements.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  "All",
                  "Order Placed",
                  "Picked",
                  "Packed",
                  "Shipped",
                  "Delivered",
                ] as const
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderFilter(status)}
                  className={`h-8 cursor-pointer rounded-[3px] px-3 text-[12px] font-semibold transition-colors ${
                    orderFilter === status
                      ? "bg-primary text-primary-foreground"
                      : "border border-[#dfe4ed] bg-surface text-[#3d4750] hover:border-primary hover:text-primary"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="mt-6 rounded-[4px] border border-dashed border-[#dfe4ed] bg-background/40 px-6 py-12 text-center">
              <p className="text-[14px] font-semibold text-[#141820]">
                No matching orders
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Orders placed by customers will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eff2f6] text-[12px] font-medium text-muted-foreground">
                    <th className="pb-3 font-medium">Order ID</th>
                    <th className="pb-3 font-medium">Customer</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Items</th>
                    <th className="pb-3 font-medium">Amount</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2f6] text-[13px]">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-background/60">
                      <td className="py-3.5 pr-3 font-mono text-[12.5px] font-semibold text-[#141820]">
                        {order.id}
                      </td>
                      <td className="py-3.5 pr-3 font-medium text-[#181d25]">
                        {order.customer}
                      </td>
                      <td className="py-3.5 pr-3 text-[12.5px] text-muted-foreground">
                        {order.date}
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-[12.5px] text-[#4a5260]">
                        {order.itemsCount}
                      </td>
                      <td className="py-3.5 pr-3 font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
                        {order.amount}
                      </td>
                      <td className="py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </AdminShell>
  );
}
