"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MdArrowDropUp,
  MdChevronRight,
  MdKeyboardArrowDown,
  MdOutlineDonutLarge,
  MdOutlineGroup,
  MdOutlineMonetizationOn,
  MdOutlineShoppingBag,
} from "react-icons/md";
import { AdminShell, type AdminSection } from "@/components/admin-shell";
import {
  ADMIN_ORDERS,
  CUSTOMER_SEGMENTS,
  DAILY_SALES_SERIES,
  DATE_RANGE_PRESETS,
  INVENTORY_ALERTS,
  MONTHLY_SALES_SERIES,
  TOP_PERFORMING_PRODUCTS,
  WEEKLY_SALES_SERIES,
  type OrderStatus,
} from "@/data/admin-dashboard";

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

function StatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    Delivered: "bg-[#e8f8f0] text-[#188656]",
    Processing: "bg-primary/10 text-primary",
    Shipped: "bg-[#e7f1ff] text-[#0656be]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2.5 py-1 text-[11.5px] leading-none font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function AdminPortalView() {
  const [activeSection, setActiveSection] = useState<AdminSection>("Overview");
  const [presetIndex, setPresetIndex] = useState(0);
  const [granularity, setGranularity] = useState<ChartGranularity>("Daily");
  const [isGranularityOpen, setIsGranularityOpen] = useState(false);
  const [orderFilter, setOrderFilter] = useState<"All" | OrderStatus>("All");

  const granularityRef = useRef<HTMLDivElement>(null);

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

  const activePreset = DATE_RANGE_PRESETS[presetIndex];

  const chartConfig = useMemo(() => {
    if (granularity === "Weekly") {
      return { data: WEEKLY_SALES_SERIES, maxTick: 48000 };
    }
    if (granularity === "Monthly") {
      return { data: MONTHLY_SALES_SERIES, maxTick: 140000 };
    }
    return { data: DAILY_SALES_SERIES, maxTick: 8000 };
  }, [granularity]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "All") return ADMIN_ORDERS;
    return ADMIN_ORDERS.filter((o) => o.status === orderFilter);
  }, [orderFilter]);

  return (
    <AdminShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      presetIndex={presetIndex}
      onPresetChange={setPresetIndex}
    >
      {activeSection === "Overview" && (
        <>
          {/* ROW 1: 4 KPI Metric Cards */}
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
                  {activePreset.revenue}
                </span>
                <span className="mt-1 inline-flex items-center font-mono text-[11.5px] font-semibold text-[#188656]">
                  <MdArrowDropUp className="-ml-1 size-4.5" />
                  {activePreset.revenueDelta}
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
                  {activePreset.orders}
                </span>
                <span className="mt-1 inline-flex items-center font-mono text-[11.5px] font-semibold text-[#188656]">
                  <MdArrowDropUp className="-ml-1 size-4.5" />
                  {activePreset.ordersDelta}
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
                  {activePreset.customers}
                </span>
                <span className="mt-1 inline-flex items-center font-mono text-[11.5px] font-semibold text-[#188656]">
                  <MdArrowDropUp className="-ml-1 size-4.5" />
                  {activePreset.customersDelta}
                </span>
              </div>
            </div>

            {/* KPI 4: Conversion Rate */}
            <div className="flex items-start gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface p-5">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[3px] bg-[#6e4aff]/10 text-[#6e4aff]">
                <MdOutlineDonutLarge className="size-[21px]" />
              </span>
              <div className="flex flex-col">
                <span className="text-[12.5px] font-medium text-[#5c6574]">
                  Conversion Rate
                </span>
                <span className="mt-1 font-mono text-[22px] leading-tight font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
                  {activePreset.conversionRate}
                </span>
                <span className="mt-1 inline-flex items-center font-mono text-[11.5px] font-semibold text-[#188656]">
                  <MdArrowDropUp className="-ml-1 size-4.5" />
                  {activePreset.conversionDelta}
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

                {/* Granularity Dropdown (Daily / Weekly / Monthly) */}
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

              {/* Headline Figure + Comparison */}
              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="font-mono text-[26px] font-bold tracking-[-0.025em] text-[#141820] tabular-nums">
                  {activePreset.revenue}
                </span>
                <span className="inline-flex items-center font-mono text-[12px] font-semibold text-[#188656]">
                  <MdArrowDropUp className="-mr-0.5 size-5" />
                  {activePreset.revenueDelta}
                </span>
                <span className="text-[12px] text-muted-foreground">
                  {activePreset.comparisonText}
                </span>
              </div>

              <div className="mt-4">
                <SalesOverviewChart
                  data={chartConfig.data}
                  maxTick={chartConfig.maxTick}
                />
              </div>
            </section>

            {/* Inventory Alerts */}
            <section
              aria-label="Inventory alerts"
              className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <div>
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                  Inventory Alerts
                </h2>

                <ul className="mt-4 divide-y divide-[#eff2f6]">
                  {INVENTORY_ALERTS.map((alert) => (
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
                          <span className="truncate text-[13px] font-semibold text-[#141820]">
                            {alert.title}
                          </span>
                          <span className="mt-0.5 text-[11.5px] text-muted-foreground">
                            {alert.statusText}
                          </span>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[12px] font-semibold text-[#d48817] tabular-nums">
                        {alert.remaining} left
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/admin/products"
                className="mt-2 flex w-full items-center justify-between border-t border-[#eff2f6] pt-3.5 text-left text-[12.5px] font-medium text-[#141820] transition-colors duration-150 hover:text-primary"
              >
                <span>View all alerts</span>
                <MdChevronRight className="size-4.5 text-muted-foreground" />
              </Link>
            </section>
          </div>

          {/* ROW 3: Recent Orders Table + Customer Segments Donut */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_330px]">
            {/* Recent Orders */}
            <section
              aria-label="Recent orders"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                  Recent Orders
                </h2>

                <Link
                  href="/admin/orders"
                  className="inline-flex h-8 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12px] font-medium text-[#2b313b] transition-colors duration-150 hover:border-primary hover:text-primary"
                >
                  View all
                </Link>
              </div>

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
                    {ADMIN_ORDERS.slice(0, 5).map((order) => (
                      <tr
                        key={order.id}
                        className="transition-colors duration-150 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-background/60"
                      >
                        <td className="py-3.5 pr-3 font-mono text-[12.5px] font-semibold text-[#141820]">
                          {order.id}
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
            </section>

            {/* Customer Segments Donut */}
            <section
              aria-label="Customer segments"
              className="flex flex-col justify-between rounded-[4px] border border-[#e6eaf0] bg-surface p-6"
            >
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-[#141820]">
                Customer Segments
              </h2>

              <div className="my-3">
                <CustomerSegmentsDonut totalLabel={activePreset.customers} />
              </div>

              <ul className="flex flex-col gap-2.5 pt-1 text-[12.5px]">
                {CUSTOMER_SEGMENTS.map((segment) => (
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

          {/* ROW 4: Top Products 5-Card Grid */}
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

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {TOP_PERFORMING_PRODUCTS.map((product) => (
                <Link
                  key={product.id}
                  href={`/shop/${product.productId}`}
                  className="group flex flex-col"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-[3px] bg-[#eeeeef]">
                    <Image
                      src={product.image}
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
                    {product.soldLabel}
                  </span>

                  <span className="mt-1.5 font-mono text-[13.5px] font-bold text-primary tabular-nums">
                    {product.revenueLabel}
                  </span>
                </Link>
              ))}
            </div>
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
              {(["All", "Delivered", "Processing", "Shipped"] as const).map(
                (status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`h-8 cursor-pointer rounded-[3px] px-3 text-[12px] font-medium transition-colors duration-150 ${
                      orderFilter === status
                        ? "bg-primary text-primary-foreground"
                        : "border border-[#dfe4ed] bg-surface text-[#3d4750] hover:border-primary hover:text-primary"
                    }`}
                  >
                    {status}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#eff2f6] text-[12px] font-medium text-muted-foreground">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Items</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2f6] text-[13px]">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-background/60">
                    <td className="py-3.5 pr-3 font-mono font-semibold text-[#141820]">
                      {order.id}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-[#181d25]">
                          {order.customer}
                        </span>
                        <span className="text-[11.5px] text-muted-foreground">
                          {order.email}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 font-mono text-[12px] text-[#4a5260]">
                      {order.itemsCount}{" "}
                      {order.itemsCount === 1 ? "piece" : "pieces"}
                    </td>
                    <td className="py-3.5 pr-3 text-muted-foreground">
                      {order.date}
                    </td>
                    <td className="py-3.5 pr-3 font-mono font-semibold text-[#141820] tabular-nums">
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
        </section>
      )}

      {/* OTHER SIDEBAR SECTIONS */}
      {activeSection !== "Overview" && activeSection !== "Orders" && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-[4px] border border-[#e6eaf0] bg-surface p-7 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-primary uppercase">
              D smocks Admin &middot; {activeSection}
            </span>
            <h2 className="mt-1 font-serif text-2xl tracking-[-0.015em] text-[#141820]">
              {activeSection} workspace is synced with live storefront metrics.
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Reporting window: {activePreset.label} &middot;{" "}
              {activePreset.customers} active customer profiles.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveSection("Overview")}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-97 hover:bg-[#054aa3]"
          >
            Return to Overview
          </button>
        </section>
      )}
    </AdminShell>
  );
}
