"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CUSTOMER_SEGMENTS,
  SIDEBAR_SPARKLINE_SERIES,
  type SalesPoint,
} from "@/data/admin-dashboard";

interface CustomSalesTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    value?: number;
    payload?: SalesPoint;
  }>;
}

function SalesTooltipCard({ active, payload }: CustomSalesTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  const rawVal = payload[0]?.value ?? point?.revenue ?? 0;

  return (
    <div className="rounded-[4px] border border-[#e3e7ef] bg-surface px-3.5 py-2 shadow-[0_10px_28px_-6px_rgba(15,23,42,0.16)]">
      <p className="text-[11px] font-medium text-muted-foreground">
        {point?.fullDate}
      </p>
      <p className="mt-0.5 font-mono text-[14px] font-bold text-[#141820] tabular-nums">
        £{Number(rawVal).toLocaleString("en-GB")}
      </p>
    </div>
  );
}

export function SalesOverviewChart({
  data,
  maxTick,
}: {
  data: readonly SalesPoint[];
  maxTick: number;
}) {
  const ticks = [0, maxTick * 0.25, maxTick * 0.5, maxTick * 0.75, maxTick];

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={[...data]}
          margin={{ top: 14, right: 10, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="dsmocksSalesFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0656BE" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#0656BE" stopOpacity={0.01} />
            </linearGradient>
          </defs>

          <CartesianGrid
            stroke="#EEF1F6"
            strokeDasharray="0"
            vertical={false}
          />

          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            interval={0}
            tick={{
              fill: "#7A8394",
              fontSize: 11,
              fontFamily: "var(--font-ibm-plex-mono), monospace",
            }}
            dy={8}
          />

          <YAxis
            domain={[0, maxTick]}
            ticks={ticks}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value: number) =>
              value === 0 ? "£0" : `£${Math.round(value / 1000)}K`
            }
            tick={{
              fill: "#7A8394",
              fontSize: 11,
              fontFamily: "var(--font-ibm-plex-mono), monospace",
            }}
          />

          <Tooltip
            content={<SalesTooltipCard />}
            cursor={{
              stroke: "#0656BE",
              strokeWidth: 1,
              strokeDasharray: "3 3",
            }}
          />

          <Area
            type="monotone"
            dataKey="revenue"
            stroke="#0656BE"
            strokeWidth={2.2}
            fill="url(#dsmocksSalesFill)"
            dot={false}
            activeDot={{
              r: 5,
              fill: "#0656BE",
              stroke: "#FFFFFF",
              strokeWidth: 2,
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SidebarSparklineChart() {
  return (
    <div className="h-12 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={SIDEBAR_SPARKLINE_SERIES}
          margin={{ top: 4, right: 0, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient
              id="dsmocksSidebarSpark"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor="#0656BE" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#0656BE" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke="#0656BE"
            strokeWidth={1.75}
            fill="url(#dsmocksSidebarSpark)"
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CustomerSegmentsDonut({ totalLabel }: { totalLabel: string }) {
  return (
    <div className="relative mx-auto h-[196px] w-[196px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={[...CUSTOMER_SEGMENTS]}
            dataKey="share"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={86}
            paddingAngle={3}
            startAngle={90}
            endAngle={-270}
            stroke="none"
          >
            {CUSTOMER_SEGMENTS.map((segment) => (
              <Cell key={segment.name} fill={segment.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-[20px] leading-none font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
          {totalLabel}
        </span>
        <span className="mt-1 text-[11.5px] font-medium text-muted-foreground">
          Total
        </span>
      </div>
    </div>
  );
}
