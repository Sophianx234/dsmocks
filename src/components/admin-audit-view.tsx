"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MdOutlineDeleteOutline,
  MdOutlineFileDownload,
  MdOutlineGroup,
  MdOutlineHistory,
  MdOutlineRefresh,
  MdOutlineSearch,
  MdOutlineToday,
} from "react-icons/md";
import { AdminShell, matchesAdminDateRange } from "@/components/admin-shell";
import type { AuditLogEntry, AuditResource } from "@/lib/server-audit-log";

type ResourceFilter = "all" | AuditResource;

const RESOURCE_FILTERS: readonly { id: ResourceFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "order", label: "Order" },
  { id: "product", label: "Product" },
  { id: "category", label: "Category" },
  { id: "customer", label: "Customer" },
  { id: "delivery", label: "Delivery" },
  { id: "team", label: "Team" },
  { id: "media", label: "Media" },
];

const RESOURCE_BADGE_STYLES: Record<AuditResource, string> = {
  order: "bg-primary/[0.08] text-primary ring-primary/20",
  product: "bg-[#f3f4f6] text-[#1f2937] ring-[#d1d5db]",
  category: "bg-[#eef2ff] text-[#3730a3] ring-[#c7d2fe]",
  customer: "bg-[#ecfdf5] text-[#065f46] ring-[#a7f3d0]",
  delivery: "bg-[#fffbeb] text-[#92400e] ring-[#fde68a]",
  team: "bg-[#fdf2f8] text-[#9d174d] ring-[#fbcfe8]",
  media: "bg-[#f5f3ff] text-[#5b21b6] ring-[#ddd6fe]",
};

function formatAuditTimestamp(iso: string): { date: string; time: string } {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) {
    return { date: iso, time: "" };
  }
  return {
    date: dt.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time: dt.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

function isDeletionAction(action: string): boolean {
  const lower = action.toLowerCase();
  return lower.includes("delete") || lower.includes("revoke");
}

function escapeCsvCell(value: string): string {
  const safe = value.replaceAll('"', '""');
  return `"${safe}"`;
}

export function AdminAuditView() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<"d1" | "node-file" | null>(null);

  const [presetIndex, setPresetIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [resourceFilter, setResourceFilter] = useState<ResourceFilter>("all");

  const loadEntries = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      const res = await fetch("/api/admin/audit", { cache: "no-store" });
      const payload = (await res.json()) as {
        ok?: boolean;
        source?: "d1" | "node-file";
        entries?: AuditLogEntry[];
        error?: string;
      };

      if (!res.ok || !payload.ok) {
        setError(payload.error || "Unable to load audit log.");
        setEntries([]);
        return;
      }

      setEntries(Array.isArray(payload.entries) ? payload.entries : []);
      setSource(payload.source ?? null);
    } catch {
      setError("Network error while loading audit log.");
      setEntries([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/audit", { cache: "no-store" })
      .then(async (res) => {
        const payload = (await res.json()) as {
          ok?: boolean;
          source?: "d1" | "node-file";
          entries?: AuditLogEntry[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !payload.ok) {
          setError(payload.error || "Unable to load audit log.");
          setEntries([]);
          return;
        }
        setEntries(Array.isArray(payload.entries) ? payload.entries : []);
        setSource(payload.source ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Network error while loading audit log.");
          setEntries([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (!matchesAdminDateRange(entry.createdAt, presetIndex)) {
        return false;
      }
      if (resourceFilter !== "all" && entry.resource !== resourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.actorRole.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.resource.toLowerCase().includes(q) ||
        entry.targetId.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q)
      );
    });
  }, [entries, presetIndex, resourceFilter, searchQuery]);

  const kpis = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const actors = new Set<string>();
    let todayCount = 0;
    let criticalDeletions = 0;

    for (const entry of filteredEntries) {
      actors.add((entry.actorEmail || entry.actorName).toLowerCase());
      const dt = new Date(entry.createdAt);
      if (!Number.isNaN(dt.getTime()) && dt >= todayStart) {
        todayCount += 1;
      }
      if (isDeletionAction(entry.action)) {
        criticalDeletions += 1;
      }
    }

    return {
      total: filteredEntries.length,
      today: todayCount,
      uniqueActors: actors.size,
      criticalDeletions,
    };
  }, [filteredEntries]);

  const handleExportCsv = () => {
    const header = [
      "Timestamp",
      "Actor",
      "Email",
      "Role",
      "Action",
      "Resource",
      "Target ID",
      "Summary",
    ];
    const rows = filteredEntries.map((e) => [
      e.createdAt,
      e.actorName,
      e.actorEmail,
      e.actorRole,
      e.action,
      e.resource,
      e.targetId,
      e.summary,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dsmocks-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell
      activeSection="Audit Log"
      presetIndex={presetIndex}
      onPresetChange={setPresetIndex}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 p-5 sm:p-7">
        {/* Page Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              Security &amp; Compliance
            </p>
            <h2 className="mt-0.5 text-[22px] font-semibold tracking-[-0.02em] text-[#141820]">
              Admin Activity Trail
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Immutable record of privileged actions across orders, catalog,
              delivery settings, customers, and team access.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {source && (
              <span className="inline-flex h-8 items-center rounded-[3px] border border-[#e5e9f0] bg-surface px-2.5 font-mono text-[11px] text-muted-foreground">
                {source === "d1" ? "Cloudflare D1" : "Local Store"}
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredEntries.length === 0}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] font-medium text-[#2b313b] transition-colors hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <MdOutlineFileDownload className="size-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => void loadEntries(true)}
              disabled={isRefreshing}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <MdOutlineRefresh
                className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        {/* KPI Summary Row */}
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[4px] border border-[#e5e9f0] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-muted-foreground">
                Total Events
              </p>
              <MdOutlineHistory className="size-4 text-[#7a8394]" />
            </div>
            <p className="mt-2 font-mono text-[24px] leading-none font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
              {kpis.total}
            </p>
          </div>

          <div className="rounded-[4px] border border-[#e5e9f0] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-muted-foreground">
                Today
              </p>
              <MdOutlineToday className="size-4 text-primary" />
            </div>
            <p className="mt-2 font-mono text-[24px] leading-none font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
              {kpis.today}
            </p>
          </div>

          <div className="rounded-[4px] border border-[#e5e9f0] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-muted-foreground">
                Unique Actors
              </p>
              <MdOutlineGroup className="size-4 text-[#188656]" />
            </div>
            <p className="mt-2 font-mono text-[24px] leading-none font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
              {kpis.uniqueActors}
            </p>
          </div>

          <div className="rounded-[4px] border border-[#e5e9f0] bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-medium text-muted-foreground">
                Critical Deletions
              </p>
              <MdOutlineDeleteOutline className="size-4 text-[#d9383a]" />
            </div>
            <p className="mt-2 font-mono text-[24px] leading-none font-bold tracking-[-0.02em] text-[#141820] tabular-nums">
              {kpis.criticalDeletions}
            </p>
          </div>
        </div>

        {/* Filters & Table Card */}
        <div className="rounded-[4px] border border-[#e5e9f0] bg-surface">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-[#e5e9f0] p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <MdOutlineSearch className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#7a8394]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search actor, email, action, target ID..."
                className="h-9 w-full rounded-[4px] border border-[#dfe4ed] bg-background pr-3 pl-9 text-[12.5px] text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-surface focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {RESOURCE_FILTERS.map((filter) => {
                const isActive = resourceFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setResourceFilter(filter.id)}
                    className={`h-8 cursor-pointer rounded-[3px] px-2.5 text-[12px] font-medium transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "border border-[#e5e9f0] bg-surface text-[#4a5260] hover:border-primary/40 hover:text-primary"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          {error ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <p className="text-[13.5px] font-semibold text-[#d9383a]">
                {error}
              </p>
              <button
                type="button"
                onClick={() => void loadEntries(true)}
                className="mt-3 inline-flex h-8 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] px-3 text-[12px] font-medium text-foreground hover:border-primary hover:text-primary"
              >
                Try again
              </button>
            </div>
          ) : isLoading ? (
            <div className="px-6 py-14 text-center text-[13px] text-muted-foreground">
              Loading audit events...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="inline-flex size-10 items-center justify-center rounded-[4px] bg-background text-[#7a8394] ring-1 ring-[#e5e9f0]">
                <MdOutlineHistory className="size-5" />
              </span>
              <p className="mt-3 text-[14px] font-semibold text-[#141820]">
                No audit events match your filters
              </p>
              <p className="mt-1 max-w-md text-[12.5px] text-muted-foreground">
                Privileged mutations across orders, products, categories,
                delivery rules, customers, and team invites appear here
                automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e9f0] bg-[#f8f9fb] text-[11px] font-semibold tracking-[0.04em] text-[#5c6575] uppercase">
                    <th className="px-4 py-3">Timestamp</th>
                    <th className="px-4 py-3">Actor</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Target ID</th>
                    <th className="px-4 py-3">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2f6] text-[12.5px]">
                  {filteredEntries.map((entry) => {
                    const ts = formatAuditTimestamp(entry.createdAt);
                    const destructive = isDeletionAction(entry.action);
                    const badgeStyle =
                      RESOURCE_BADGE_STYLES[entry.resource] ??
                      "bg-[#f3f4f6] text-[#1f2937] ring-[#d1d5db]";

                    return (
                      <tr
                        key={entry.id}
                        className="transition-colors hover:bg-[#f9fafc]"
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-mono text-[11.5px] font-medium text-[#141820] tabular-nums">
                            {ts.date}
                          </div>
                          {ts.time && (
                            <div className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                              {ts.time}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-[#141820]">
                                {entry.actorName}
                              </span>
                              <span className="inline-flex h-4.5 items-center rounded-[3px] bg-primary/[0.07] px-1.5 text-[10px] font-semibold text-primary">
                                {entry.actorRole}
                              </span>
                            </div>
                            {entry.actorEmail && (
                              <span className="text-[11px] text-muted-foreground">
                                {entry.actorEmail}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-[3px] px-2 py-0.5 font-mono text-[11px] font-semibold ${
                              destructive
                                ? "bg-[#fef2f2] text-[#b91c1c] ring-1 ring-[#fecaca]"
                                : "bg-[#f4f6f9] text-[#2b313b] ring-1 ring-[#e2e6ee]"
                            }`}
                          >
                            {entry.action}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-[3px] px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ${badgeStyle}`}
                          >
                            {entry.resource}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap font-mono text-[11.5px] text-[#4a5260] tabular-nums">
                          {entry.targetId}
                        </td>

                        <td className="px-4 py-3 text-[#2b313b]">
                          {entry.summary}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
