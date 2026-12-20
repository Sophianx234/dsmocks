"use client";

import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MdAdd,
  MdArrowDownward,
  MdArrowUpward,
  MdCheck,
  MdClose,
  MdContentCopy,
  MdDeleteOutline,
  MdEdit,
  MdOutlineFileDownload,
  MdOutlineLocalShipping,
  MdOutlineStorefront,
  MdPhone,
  MdSearch,
  MdSwapVert,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import {
  DELIVERY_ZONE_TABS,
  INITIAL_COURIER_CONTACTS,
  INITIAL_DELIVERY_RULES,
  INITIAL_DELIVERY_ZONES,
  type CourierContactRecord,
  type DeliveryZoneRecord,
  type DeliveryZoneScope,
  type DeliveryZoneTab,
  type GeneralDeliveryRules,
} from "@/data/admin-delivery";

const WINDOW_PRESETS = [
  "Same day – 24 hrs",
  "1–2 business days",
  "2–4 business days",
  "4–7 business days",
] as const;

const deliveryTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
});

const columnHelper = createColumnHelper<
  typeof deliveryTableFeatures,
  DeliveryZoneRecord
>();

function formatGhs(amount: number): string {
  return `GHS ${amount.toLocaleString("en-GH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface EditorialSwitchProps {
  checked: boolean;
  onChange: (nextValue: boolean) => void;
  ariaLabel: string;
  size?: "sm" | "md";
}

function EditorialSwitch({
  checked,
  onChange,
  ariaLabel,
  size = "md",
}: EditorialSwitchProps) {
  const isSmall = size === "sm";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-[3px] border transition-colors duration-150 ease-[var(--ease-out)] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
        isSmall ? "h-5 w-9 p-0.5" : "h-6 w-11 p-0.5"
      } ${
        checked
          ? "border-primary bg-primary"
          : "border-[#cfd6e2] bg-[#e5e9f0] hover:border-[#b5becd]"
      }`}
    >
      <span
        className={`inline-block rounded-[2px] bg-surface shadow-2xs transition-transform duration-150 ease-[var(--ease-out)] ${
          isSmall
            ? `size-3.5 ${checked ? "translate-x-4" : "translate-x-0"}`
            : `size-4.5 ${checked ? "translate-x-5" : "translate-x-0"}`
        }`}
      />
    </button>
  );
}

interface ZoneDrawerFormState {
  name: string;
  scope: DeliveryZoneScope;
  areas: string[];
  areaDraft: string;
  feeGhs: string;
  estimatedWindow: string;
  freeDeliveryEligible: boolean;
  courierName: string;
  courierPhone: string;
  active: boolean;
}

const DEFAULT_ZONE_FORM: ZoneDrawerFormState = {
  name: "",
  scope: "Greater Accra",
  areas: [],
  areaDraft: "",
  feeGhs: "45.00",
  estimatedWindow: "1–2 business days",
  freeDeliveryEligible: true,
  courierName: "",
  courierPhone: "",
  active: true,
};

interface CourierFormState {
  name: string;
  phoneWhatsapp: string;
  coverageArea: string;
  notes: string;
}

const DEFAULT_COURIER_FORM: CourierFormState = {
  name: "",
  phoneWhatsapp: "+233 ",
  coverageArea: "",
  notes: "",
};

export function AdminDeliveryView() {
  // 1. General Delivery Rules state + saved snapshot
  const [savedRules, setSavedRules] = useState<GeneralDeliveryRules>(() => ({
    ...INITIAL_DELIVERY_RULES,
  }));
  const [rulesDraft, setRulesDraft] = useState<GeneralDeliveryRules>(() => ({
    ...INITIAL_DELIVERY_RULES,
  }));
  const [thresholdInput, setThresholdInput] = useState<string>(
    String(INITIAL_DELIVERY_RULES.freeDeliveryThresholdGhs),
  );
  const [rulesSavedFlash, setRulesSavedFlash] = useState(false);

  // 2. Delivery Zones state
  const [zones, setZones] = useState<DeliveryZoneRecord[]>(() => [
    ...INITIAL_DELIVERY_ZONES,
  ]);
  const [activeTab, setActiveTab] = useState<DeliveryZoneTab>("All Zones");
  const [zoneSearch, setZoneSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [deletedZoneUndo, setDeletedZoneUndo] =
    useState<DeliveryZoneRecord | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // 3. Right-side Slide-Over Drawer (Create / Edit Zone)
  const [drawerMode, setDrawerMode] = useState<"add" | "edit" | null>(null);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneForm, setZoneForm] =
    useState<ZoneDrawerFormState>(DEFAULT_ZONE_FORM);
  const [zoneFormError, setZoneFormError] = useState<string | null>(null);
  const [confirmDrawerDelete, setConfirmDrawerDelete] = useState(false);

  // 4. Courier & Dispatch Contacts state
  const [couriers, setCouriers] = useState<CourierContactRecord[]>(() => [
    ...INITIAL_COURIER_CONTACTS,
  ]);
  const [courierEditorMode, setCourierEditorMode] = useState<
    "add" | "edit" | null
  >(null);
  const [editingCourierId, setEditingCourierId] = useState<string | null>(null);
  const [courierForm, setCourierForm] =
    useState<CourierFormState>(DEFAULT_COURIER_FORM);
  const [courierFormError, setCourierFormError] = useState<string | null>(null);
  const [copiedCourierId, setCopiedCourierId] = useState<string | null>(null);
  const [deletedCourierUndo, setDeletedCourierUndo] =
    useState<CourierContactRecord | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSortMenuOpen && !drawerMode) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        isSortMenuOpen &&
        rootRef.current &&
        !(event.target as HTMLElement).closest("[data-delivery-popover]")
      ) {
        setIsSortMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (drawerMode) {
          setDrawerMode(null);
          setConfirmDrawerDelete(false);
        } else {
          setIsSortMenuOpen(false);
        }
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSortMenuOpen, drawerMode]);

  useEffect(() => {
    if (!rulesSavedFlash) return;
    const timer = window.setTimeout(() => setRulesSavedFlash(false), 3000);
    return () => window.clearTimeout(timer);
  }, [rulesSavedFlash]);

  useEffect(() => {
    if (!exportNotice) return;
    const timer = window.setTimeout(() => setExportNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [exportNotice]);

  // Detect unsaved changes in General Delivery Rules
  const isRulesDirty = useMemo(() => {
    const parsedThreshold =
      Number.parseFloat(thresholdInput.replace(/,/g, "")) || 0;
    return (
      rulesDraft.freeDeliveryEnabled !== savedRules.freeDeliveryEnabled ||
      parsedThreshold !== savedRules.freeDeliveryThresholdGhs ||
      rulesDraft.storePickupEnabled !== savedRules.storePickupEnabled ||
      rulesDraft.pickupAddress !== savedRules.pickupAddress ||
      rulesDraft.pickupHours !== savedRules.pickupHours ||
      rulesDraft.pickupInstructions !== savedRules.pickupInstructions ||
      rulesDraft.defaultDispatchNote !== savedRules.defaultDispatchNote
    );
  }, [rulesDraft, savedRules, thresholdInput]);

  const handleSaveRules = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedThreshold = Math.max(
      0,
      Number.parseFloat(thresholdInput.replace(/,/g, "")) || 0,
    );
    const nextSaved: GeneralDeliveryRules = {
      ...rulesDraft,
      freeDeliveryThresholdGhs: Number(parsedThreshold.toFixed(2)),
      pickupAddress: rulesDraft.pickupAddress.trim(),
      pickupHours: rulesDraft.pickupHours.trim(),
      pickupInstructions: rulesDraft.pickupInstructions.trim(),
      defaultDispatchNote: rulesDraft.defaultDispatchNote.trim(),
    };
    setSavedRules(nextSaved);
    setRulesDraft(nextSaved);
    setThresholdInput(String(nextSaved.freeDeliveryThresholdGhs));
    setRulesSavedFlash(true);
  };

  const handleDiscardRules = () => {
    setRulesDraft({ ...savedRules });
    setThresholdInput(String(savedRules.freeDeliveryThresholdGhs));
  };

  // Filtered Delivery Zones
  const filteredZones = useMemo(() => {
    const q = zoneSearch.trim().toLowerCase();
    return zones.filter((zone) => {
      if (activeTab === "Greater Accra" && zone.scope !== "Greater Accra") {
        return false;
      }
      if (activeTab === "Regional Ghana" && zone.scope !== "Regional Ghana") {
        return false;
      }
      if (activeTab === "International" && zone.scope !== "International") {
        return false;
      }
      if (activeTab === "Active Only" && !zone.active) return false;

      if (
        q &&
        !zone.name.toLowerCase().includes(q) &&
        !zone.courierName.toLowerCase().includes(q) &&
        !zone.areas.some((a) => a.toLowerCase().includes(q))
      ) {
        return false;
      }

      return true;
    });
  }, [zones, activeTab, zoneSearch]);

  const openAddZoneDrawer = () => {
    setEditingZoneId(null);
    setZoneForm(DEFAULT_ZONE_FORM);
    setZoneFormError(null);
    setConfirmDrawerDelete(false);
    setDrawerMode("add");
  };

  const openEditZoneDrawer = useCallback((zone: DeliveryZoneRecord) => {
    setEditingZoneId(zone.id);
    setZoneForm({
      name: zone.name,
      scope: zone.scope,
      areas: [...zone.areas],
      areaDraft: "",
      feeGhs: zone.feeGhs.toFixed(2),
      estimatedWindow: zone.estimatedWindow,
      freeDeliveryEligible: zone.freeDeliveryEligible,
      courierName: zone.courierName,
      courierPhone: zone.courierPhone,
      active: zone.active,
    });
    setZoneFormError(null);
    setConfirmDrawerDelete(false);
    setDrawerMode("edit");
  }, []);

  const handleToggleZoneActive = useCallback((zoneId: string) => {
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, active: !z.active } : z)),
    );
  }, []);

  const handleDeleteZone = useCallback((zone: DeliveryZoneRecord) => {
    setZones((prev) => prev.filter((z) => z.id !== zone.id));
    setDeletedZoneUndo(zone);
    setDrawerMode(null);
    setConfirmDrawerDelete(false);
  }, []);

  const handleUndoDeleteZone = () => {
    if (!deletedZoneUndo) return;
    setZones((prev) => {
      if (prev.some((z) => z.id === deletedZoneUndo.id)) return prev;
      return [deletedZoneUndo, ...prev];
    });
    setDeletedZoneUndo(null);
  };

  // Tag / Comma-separated parser inside Zone Slide-Over Drawer
  const commitAreaDraftTokens = (rawInput: string) => {
    const tokens = rawInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    setZoneForm((prev) => {
      const existingLower = new Set(prev.areas.map((a) => a.toLowerCase()));
      const additions = tokens.filter(
        (tok) => !existingLower.has(tok.toLowerCase()),
      );
      return {
        ...prev,
        areas: [...prev.areas, ...additions],
        areaDraft: "",
      };
    });
  };

  const handleZoneDrawerSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = zoneForm.name.trim();
    const pendingTokens = zoneForm.areaDraft
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const mergedAreas = Array.from(
      new Set([...zoneForm.areas, ...pendingTokens]),
    );
    const parsedFee = Number.parseFloat(zoneForm.feeGhs);
    const trimmedWindow = zoneForm.estimatedWindow.trim();

    if (!trimmedName) {
      setZoneFormError("Enter a delivery zone name (e.g. Accra Metro).");
      return;
    }
    if (mergedAreas.length === 0) {
      setZoneFormError("Add at least one covered area, city, or region.");
      return;
    }
    if (Number.isNaN(parsedFee) || parsedFee < 0) {
      setZoneFormError("Enter a valid flat delivery fee in GHS.");
      return;
    }
    if (!trimmedWindow) {
      setZoneFormError(
        "Enter an estimated delivery window (e.g. 1–2 business days).",
      );
      return;
    }

    if (drawerMode === "edit" && editingZoneId) {
      setZones((prev) =>
        prev.map((z) =>
          z.id === editingZoneId
            ? {
                ...z,
                name: trimmedName,
                scope: zoneForm.scope,
                areas: mergedAreas,
                feeGhs: Number(parsedFee.toFixed(2)),
                estimatedWindow: trimmedWindow,
                freeDeliveryEligible: zoneForm.freeDeliveryEligible,
                courierName: zoneForm.courierName.trim(),
                courierPhone: zoneForm.courierPhone.trim(),
                active: zoneForm.active,
              }
            : z,
        ),
      );
    } else {
      const created: DeliveryZoneRecord = {
        id: `zone-custom-${zones.length + 1}`,
        name: trimmedName,
        scope: zoneForm.scope,
        areas: mergedAreas,
        feeGhs: Number(parsedFee.toFixed(2)),
        estimatedWindow: trimmedWindow,
        freeDeliveryEligible: zoneForm.freeDeliveryEligible,
        courierName: zoneForm.courierName.trim(),
        courierPhone: zoneForm.courierPhone.trim(),
        active: zoneForm.active,
      };
      setZones((prev) => [created, ...prev]);
    }

    setDrawerMode(null);
    setConfirmDrawerDelete(false);
  };

  const handleExportZonesCsv = () => {
    const header = [
      "Zone Name",
      "Scope",
      "Areas Covered",
      "Delivery Fee (GHS)",
      "Est. Delivery Time",
      "Free Threshold Eligible",
      "Assigned Courier",
      "Courier Phone",
      "Status",
    ].join(",");

    const rows = filteredZones
      .map((z) =>
        [
          `"${z.name.replace(/"/g, '""')}"`,
          z.scope,
          `"${z.areas.join("; ").replace(/"/g, '""')}"`,
          z.feeGhs.toFixed(2),
          `"${z.estimatedWindow}"`,
          z.freeDeliveryEligible ? "Yes" : "No",
          `"${z.courierName.replace(/"/g, '""')}"`,
          `"${z.courierPhone}"`,
          z.active ? "Active" : "Inactive",
        ].join(","),
      )
      .join("\n");

    const blob = new Blob([`${header}\n${rows}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dsmocks-delivery-zones.csv";
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    setExportNotice(`Exported ${filteredZones.length} zones`);
  };

  // Courier Contacts CRUD
  const openAddCourierEditor = () => {
    setEditingCourierId(null);
    setCourierForm(DEFAULT_COURIER_FORM);
    setCourierFormError(null);
    setCourierEditorMode("add");
  };

  const openEditCourierEditor = (courier: CourierContactRecord) => {
    setEditingCourierId(courier.id);
    setCourierForm({
      name: courier.name,
      phoneWhatsapp: courier.phoneWhatsapp,
      coverageArea: courier.coverageArea,
      notes: courier.notes,
    });
    setCourierFormError(null);
    setCourierEditorMode("edit");
  };

  const handleCourierSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = courierForm.name.trim();
    const phone = courierForm.phoneWhatsapp.trim();
    const coverage = courierForm.coverageArea.trim();

    if (!name) {
      setCourierFormError("Enter the rider or courier service name.");
      return;
    }
    if (!phone) {
      setCourierFormError("Enter a phone or WhatsApp dispatch number.");
      return;
    }
    if (!coverage) {
      setCourierFormError("Specify the courier's coverage area.");
      return;
    }

    if (courierEditorMode === "edit" && editingCourierId) {
      setCouriers((prev) =>
        prev.map((c) =>
          c.id === editingCourierId
            ? {
                ...c,
                name,
                phoneWhatsapp: phone,
                coverageArea: coverage,
                notes: courierForm.notes.trim(),
              }
            : c,
        ),
      );
    } else {
      const created: CourierContactRecord = {
        id: `cour-new-${couriers.length + 1}`,
        name,
        phoneWhatsapp: phone,
        coverageArea: coverage,
        notes: courierForm.notes.trim(),
      };
      setCouriers((prev) => [created, ...prev]);
    }

    setCourierEditorMode(null);
    setEditingCourierId(null);
  };

  const handleDeleteCourier = (courier: CourierContactRecord) => {
    setCouriers((prev) => prev.filter((c) => c.id !== courier.id));
    setDeletedCourierUndo(courier);
    if (editingCourierId === courier.id) {
      setCourierEditorMode(null);
      setEditingCourierId(null);
    }
  };

  const handleCopyCourierPhone = (courier: CourierContactRecord) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(courier.phoneWhatsapp);
    }
    setCopiedCourierId(courier.id);
    window.setTimeout(() => setCopiedCourierId(null), 1800);
  };

  // TanStack Table v9 columns for Delivery Zones
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("name", {
          header: "Zone Name",
          sortFn: "alphanumeric",
          cell: (info) => {
            const zone = info.row.original;
            return (
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditZoneDrawer(zone)}
                    className="cursor-pointer text-left text-[13.5px] font-semibold text-[#141820] transition-colors duration-150 hover:text-primary"
                  >
                    {zone.name}
                  </button>
                  {zone.freeDeliveryEligible && (
                    <span className="rounded-[2px] bg-primary/[0.08] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                      Free ≥ GHS {savedRules.freeDeliveryThresholdGhs}
                    </span>
                  )}
                </div>
                <span className="text-[11.5px] text-muted-foreground">
                  {zone.scope}
                  {zone.courierName ? ` · ${zone.courierName}` : ""}
                </span>
              </div>
            );
          },
        }),
        columnHelper.accessor((row) => row.areas.join(", "), {
          id: "areasCovered",
          header: "Areas Covered",
          enableSorting: false,
          cell: (info) => {
            const areas = info.row.original.areas;
            const visible = areas.slice(0, 4);
            const extra = areas.length - visible.length;
            return (
              <div className="flex max-w-[300px] flex-wrap items-center gap-1">
                {visible.map((area) => (
                  <span
                    key={area}
                    className="inline-flex items-center rounded-[2px] border border-[#e3e7ef] bg-[#f5f7fa] px-2 py-0.5 text-[11.5px] font-medium text-[#343b46]"
                  >
                    {area}
                  </span>
                ))}
                {extra > 0 && (
                  <span className="inline-flex items-center rounded-[2px] bg-[#eef1f6] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#5c6574]">
                    +{extra}
                  </span>
                )}
              </div>
            );
          },
        }),
        columnHelper.accessor("feeGhs", {
          header: "Delivery Fee",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-semibold text-[#141820] tabular-nums">
              {formatGhs(info.getValue())}
            </span>
          ),
        }),
        columnHelper.accessor("estimatedWindow", {
          header: "Est. Delivery Time",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="inline-flex items-center rounded-[3px] bg-[#f4f6f9] px-2.5 py-1 font-mono text-[11.5px] font-medium text-[#343b46]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("active", {
          header: "Status",
          sortFn: "basic",
          cell: (info) => {
            const zone = info.row.original;
            return (
              <div className="inline-flex items-center gap-2.5">
                <EditorialSwitch
                  size="sm"
                  checked={zone.active}
                  ariaLabel={`Toggle ${zone.name} checkout availability`}
                  onChange={() => handleToggleZoneActive(zone.id)}
                />
                <span
                  className={`text-[12px] font-semibold ${
                    zone.active ? "text-[#15803d]" : "text-[#7a8394]"
                  }`}
                >
                  {zone.active ? "Active" : "Inactive"}
                </span>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "actions",
          header: "Actions",
          cell: (info) => {
            const zone = info.row.original;
            return (
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditZoneDrawer(zone)}
                  className="inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[12px] font-semibold text-[#2b313b] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-97 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                >
                  <MdEdit className="size-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteZone(zone)}
                  aria-label={`Delete ${zone.name}`}
                  title="Delete zone"
                  className="inline-flex size-7.5 cursor-pointer items-center justify-center rounded-[3px] text-[#6e7785] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#fee2e2] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#d9383a]"
                >
                  <MdDeleteOutline className="size-4" />
                </button>
              </div>
            );
          },
        }),
      ]),
    [
      savedRules.freeDeliveryThresholdGhs,
      openEditZoneDrawer,
      handleToggleZoneActive,
      handleDeleteZone,
    ],
  );

  const table = useTable({
    features: deliveryTableFeatures,
    columns,
    data: filteredZones,
    getRowId: (row) => row.id,
    state: { sorting },
    onSortingChange: setSorting,
  });

  const activeZonesCount = useMemo(
    () => zones.filter((z) => z.active).length,
    [zones],
  );

  const editingZoneRecord = useMemo(
    () => zones.find((z) => z.id === editingZoneId) ?? null,
    [zones, editingZoneId],
  );

  return (
    <AdminShell activeSection="Delivery">
      <div ref={rootRef} className="flex flex-col gap-5">
        {/* TOP SEGMENT TABS & PRIMARY "+ ADD ZONE" BAR (Customers-inspired header) */}
        <section
          aria-label="Delivery zone scopes and actions"
          className="flex flex-col justify-between gap-3.5 rounded-[4px] border border-[#e6eaf0] bg-surface px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center"
        >
          <div
            role="tablist"
            aria-label="Filter delivery zones by scope"
            className="inline-flex flex-wrap items-center gap-1 rounded-[3px] bg-[#f3f5f8] p-1"
          >
            {DELIVERY_ZONE_TABS.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab)}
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

          <div className="flex flex-wrap items-center gap-2.5">
            {exportNotice && (
              <span className="rounded-[3px] bg-[#e8f8f0] px-2.5 py-1.5 font-mono text-[11.5px] font-semibold text-[#188656]">
                {exportNotice}
              </span>
            )}

            <button
              type="button"
              onClick={handleExportZonesCsv}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[13px] font-semibold text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
            >
              <MdOutlineFileDownload className="size-4.5" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={openAddZoneDrawer}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] bg-primary px-4.5 text-[13px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              <MdAdd className="size-4.5" />
              <span>Add Zone</span>
            </button>
          </div>
        </section>

        {/* SECTION 1: GENERAL DELIVERY RULES (INLINE SETTINGS) */}
        <form
          onSubmit={handleSaveRules}
          aria-label="General Delivery Rules"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eff2f6] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-[16.5px] font-semibold tracking-[-0.015em] text-[#141820]">
                General Delivery Rules
              </h2>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                Checkout shipping thresholds, Accra atelier pickup availability,
                and customer dispatch notes.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {rulesSavedFlash && !isRulesDirty && (
                <span className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#e6f7ee] px-2.5 py-1 text-[12px] font-semibold text-[#15803d]">
                  <MdCheck className="size-3.5" />
                  <span>Changes saved</span>
                </span>
              )}
              {isRulesDirty && (
                <span className="inline-flex items-center rounded-[3px] bg-primary/[0.08] px-2.5 py-1 font-mono text-[11px] font-semibold text-primary">
                  Unsaved edits
                </span>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#eff2f6]">
            {/* Rule A: Free Delivery Threshold */}
            <div className="grid grid-cols-1 gap-4 p-5 sm:px-6 lg:grid-cols-[290px_1fr] lg:gap-8">
              <div>
                <div className="flex items-center gap-2">
                  <MdOutlineLocalShipping className="size-4.5 text-primary" />
                  <h3 className="text-[13.5px] font-semibold text-[#141820]">
                    Free Delivery Threshold
                  </h3>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                  Automatically waive flat zone fees on eligible domestic orders
                  above your GHS basket minimum.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <EditorialSwitch
                    checked={rulesDraft.freeDeliveryEnabled}
                    ariaLabel="Enable free delivery threshold"
                    onChange={(val) =>
                      setRulesDraft((prev) => ({
                        ...prev,
                        freeDeliveryEnabled: val,
                      }))
                    }
                  />
                  <span className="text-[13px] font-medium text-[#141820]">
                    {rulesDraft.freeDeliveryEnabled
                      ? "Free delivery threshold active"
                      : "Free delivery threshold disabled"}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor="free-threshold-ghs"
                    className="text-[12px] font-medium text-[#5c6574]"
                  >
                    Minimum order
                  </label>
                  <div
                    className={`flex h-9.5 w-40 items-center overflow-hidden rounded-[3px] border bg-surface transition-colors ${
                      rulesDraft.freeDeliveryEnabled
                        ? "border-[#dfe4ed] focus-within:border-primary"
                        : "border-[#e8ecf2] bg-[#f4f6f9] opacity-55"
                    }`}
                  >
                    <span className="border-r border-[#eff2f6] bg-[#f4f6f9] px-2.5 py-2 font-mono text-[11.5px] font-semibold text-[#4a5260]">
                      GHS
                    </span>
                    <input
                      id="free-threshold-ghs"
                      type="number"
                      min="0"
                      step="50"
                      disabled={!rulesDraft.freeDeliveryEnabled}
                      value={thresholdInput}
                      onChange={(e) => setThresholdInput(e.target.value)}
                      className="h-full w-full bg-transparent px-2.5 font-mono text-[13px] font-semibold text-[#141820] tabular-nums focus:outline-none disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Rule B: Store Pickup Option */}
            <div className="grid grid-cols-1 gap-4 p-5 sm:px-6 lg:grid-cols-[290px_1fr] lg:gap-8">
              <div>
                <div className="flex items-center gap-2">
                  <MdOutlineStorefront className="size-4.5 text-primary" />
                  <h3 className="text-[13.5px] font-semibold text-[#141820]">
                    Store Pickup Option
                  </h3>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                  Let shoppers collect handwoven pieces directly from your
                  showroom at zero courier charge.
                </p>
              </div>

              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-3">
                  <EditorialSwitch
                    checked={rulesDraft.storePickupEnabled}
                    ariaLabel="Enable store pickup option"
                    onChange={(val) =>
                      setRulesDraft((prev) => ({
                        ...prev,
                        storePickupEnabled: val,
                      }))
                    }
                  />
                  <span className="text-[13px] font-medium text-[#141820]">
                    {rulesDraft.storePickupEnabled
                      ? "Showroom pickup available at checkout"
                      : "Showroom pickup hidden at checkout"}
                  </span>
                </div>

                <div
                  className={`grid grid-cols-1 gap-3 transition-opacity sm:grid-cols-2 ${
                    rulesDraft.storePickupEnabled
                      ? "opacity-100"
                      : "pointer-events-none opacity-50"
                  }`}
                >
                  <div>
                    <label
                      htmlFor="pickup-address"
                      className="block text-[11.5px] font-semibold text-[#343b46]"
                    >
                      Pickup Address / Location
                    </label>
                    <input
                      id="pickup-address"
                      type="text"
                      value={rulesDraft.pickupAddress}
                      onChange={(e) =>
                        setRulesDraft((prev) => ({
                          ...prev,
                          pickupAddress: e.target.value,
                        }))
                      }
                      className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] text-[#141820] focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="pickup-hours"
                      className="block text-[11.5px] font-semibold text-[#343b46]"
                    >
                      Pickup Hours
                    </label>
                    <input
                      id="pickup-hours"
                      type="text"
                      value={rulesDraft.pickupHours}
                      onChange={(e) =>
                        setRulesDraft((prev) => ({
                          ...prev,
                          pickupHours: e.target.value,
                        }))
                      }
                      className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[12px] text-[#141820] focus:border-primary focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="pickup-instructions"
                      className="block text-[11.5px] font-semibold text-[#343b46]"
                    >
                      Customer Pickup Instructions
                    </label>
                    <textarea
                      id="pickup-instructions"
                      rows={2}
                      value={rulesDraft.pickupInstructions}
                      onChange={(e) =>
                        setRulesDraft((prev) => ({
                          ...prev,
                          pickupInstructions: e.target.value,
                        }))
                      }
                      className="mt-1 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 py-2 text-[12.5px] leading-relaxed text-[#141820] focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Rule C: Default Dispatch Note */}
            <div className="grid grid-cols-1 gap-4 p-5 sm:px-6 lg:grid-cols-[290px_1fr] lg:gap-8">
              <div>
                <h3 className="text-[13.5px] font-semibold text-[#141820]">
                  Default Dispatch Note
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                  Displayed beneath shipping methods on the checkout page and in
                  order receipt emails.
                </p>
              </div>

              <div>
                <label htmlFor="dispatch-note" className="sr-only">
                  Default Dispatch Note
                </label>
                <input
                  id="dispatch-note"
                  type="text"
                  value={rulesDraft.defaultDispatchNote}
                  onChange={(e) =>
                    setRulesDraft((prev) => ({
                      ...prev,
                      defaultDispatchNote: e.target.value,
                    }))
                  }
                  placeholder="Orders placed before 2:00 PM GMT dispatch the next business day."
                  className="h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] text-[#141820] focus:border-primary focus:outline-none"
                />
                <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                  Checkout preview:{" "}
                  <span className="font-medium text-[#343b46]">
                    &ldquo;{rulesDraft.defaultDispatchNote || "—"}&rdquo;
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* General Rules Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eff2f6] bg-[#fafbfc] px-5 py-3.5 sm:px-6">
            {isRulesDirty && (
              <button
                type="button"
                onClick={handleDiscardRules}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#4a5260] transition-colors hover:border-[#141820] hover:text-[#141820]"
              >
                Discard
              </button>
            )}

            <button
              type="submit"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              {rulesSavedFlash && !isRulesDirty ? (
                <>
                  <MdCheck className="size-4" />
                  <span>Saved</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>

        {/* SECTION 2: DELIVERY ZONES TABLE (EDITORIAL HAIRLINE TABLE) */}
        <section
          aria-label="Delivery Zones"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          {/* Undo Zone Delete Notice */}
          {deletedZoneUndo && (
            <div className="mx-5 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-[12.5px] sm:mx-6">
              <span className="text-[#141820]">
                Deleted zone{" "}
                <strong className="font-semibold">
                  {deletedZoneUndo.name}
                </strong>{" "}
                ({formatGhs(deletedZoneUndo.feeGhs)}).
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleUndoDeleteZone}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => setDeletedZoneUndo(null)}
                  aria-label="Dismiss undo notice"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <MdClose className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* Zones Table Toolbar */}
          <div className="flex flex-col justify-between gap-3.5 p-5 sm:px-6 md:flex-row md:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-[16.5px] font-semibold tracking-[-0.015em] text-[#141820]">
                Delivery Zones
              </h2>
              <span className="rounded-[3px] bg-[#f3f5f8] px-2.5 py-1 font-mono text-[11.5px] font-semibold text-[#343b46] tabular-nums">
                {activeZonesCount} of {zones.length} active
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Search zone or city... */}
              <div className="group flex h-9.5 w-full items-center gap-2 rounded-[3px] border border-[#e5e9f0] bg-[#f3f5f8] px-3.5 transition-colors focus-within:border-primary focus-within:bg-surface sm:w-[255px]">
                <MdSearch className="size-4.5 shrink-0 text-[#525b68] group-focus-within:text-primary" />
                <input
                  type="text"
                  value={zoneSearch}
                  onChange={(e) => setZoneSearch(e.target.value)}
                  placeholder="Search zone, city, or rider..."
                  aria-label="Search delivery zones"
                  className="w-full bg-transparent text-[12.5px] font-medium text-[#141820] placeholder:text-[#8b94a3] focus:outline-none"
                />
                {zoneSearch && (
                  <button
                    type="button"
                    onClick={() => setZoneSearch("")}
                    aria-label="Clear zone search"
                    className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center text-muted-foreground hover:text-primary"
                  >
                    <MdClose className="size-3.5" />
                  </button>
                )}
              </div>

              {/* Sort Menu */}
              <div data-delivery-popover className="relative">
                <button
                  type="button"
                  aria-label="Sort delivery zones"
                  aria-expanded={isSortMenuOpen}
                  onClick={() => setIsSortMenuOpen((prev) => !prev)}
                  className={`inline-flex size-9.5 cursor-pointer items-center justify-center rounded-[3px] border transition-colors ${
                    sorting.length > 0 || isSortMenuOpen
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-[#dfe4ed] bg-surface text-[#2b313b] hover:border-primary/60 hover:text-primary"
                  }`}
                >
                  <MdSwapVert className="size-4.5" />
                </button>

                {isSortMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1.5 w-48 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1.5 shadow-[0_14px_30px_-8px_rgba(15,23,42,0.18)]"
                  >
                    {(
                      [
                        { label: "Default Regional Order", next: [] },
                        {
                          label: "Fee: Lowest First",
                          next: [{ id: "feeGhs", desc: false }],
                        },
                        {
                          label: "Fee: Highest First",
                          next: [{ id: "feeGhs", desc: true }],
                        },
                        {
                          label: "Zone Name: A–Z",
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
                            setIsSortMenuOpen(false);
                          }}
                          className={`flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                            isCurrent
                              ? "bg-primary/8 font-semibold text-primary"
                              : "text-[#141820] hover:bg-background"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Hairline-Bordered Delivery Zones Table */}
          {filteredZones.length === 0 ? (
            <div className="mx-6 mb-6 flex flex-col items-center justify-center rounded-[4px] border border-dashed border-[#dfe4ed] bg-background/60 py-12 text-center">
              <p className="text-[14px] font-semibold text-[#141820]">
                No delivery zones match your filter
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Switch back to All Zones or create a new regional zone.
              </p>
              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("All Zones");
                    setZoneSearch("");
                  }}
                  className="inline-flex h-8.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12px] font-semibold text-[#2b313b] hover:border-primary hover:text-primary"
                >
                  Show all zones
                </button>
                <button
                  type="button"
                  onClick={openAddZoneDrawer}
                  className="inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
                >
                  <MdAdd className="size-4" />
                  <span>Add Zone</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] border-collapse text-left">
                <thead>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <tr
                      key={headerGroup.id}
                      className="border-y border-[#eff2f6] text-[12.5px] font-medium text-[#7a8394]"
                    >
                      {headerGroup.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        const sortedState = header.column.getIsSorted();
                        const isFirst = header.id === "name";
                        const isLast = header.id === "actions";

                        return (
                          <th
                            key={header.id}
                            className={`py-3.5 font-medium ${
                              isFirst
                                ? "pl-5 pr-3 sm:pl-6"
                                : isLast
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
                  {table.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      className={`transition-colors duration-150 ${
                        row.original.active
                          ? "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f8f9fb]"
                          : "bg-[#fafbfc]/70 opacity-80 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                      }`}
                    >
                      {row.getAllCells().map((cell) => {
                        const isFirst = cell.column.id === "name";
                        const isLast = cell.column.id === "actions";

                        return (
                          <td
                            key={cell.id}
                            className={`py-4 align-middle ${
                              isFirst
                                ? "pl-5 pr-3 sm:pl-6"
                                : isLast
                                  ? "pr-5 pl-3 text-right sm:pr-6"
                                  : "px-3"
                            }`}
                          >
                            <table.FlexRender cell={cell} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* SECTION 3: COURIER & DISPATCH CONTACTS (COMPACT SECONDARY LIST) */}
        <section
          aria-label="Courier and dispatch contacts"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eff2f6] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141820]">
                Courier &amp; Dispatch Contacts
              </h2>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                Preferred riders, intercity VIP/OA parcel desks, and export
                couriers assignable to delivery zones.
              </p>
            </div>

            {courierEditorMode !== "add" && (
              <button
                type="button"
                onClick={openAddCourierEditor}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#141820] transition-[transform,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-98 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
              >
                <MdAdd className="size-4" />
                <span>Add Courier</span>
              </button>
            )}
          </div>

          {/* Undo Courier Removal Notice */}
          {deletedCourierUndo && (
            <div className="mx-5 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-primary/20 bg-primary/[0.06] px-3.5 py-2 text-[12.5px] sm:mx-6">
              <span className="text-[#141820]">
                Removed courier contact{" "}
                <strong className="font-semibold">
                  {deletedCourierUndo.name}
                </strong>
                .
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCouriers((prev) => [deletedCourierUndo, ...prev]);
                    setDeletedCourierUndo(null);
                  }}
                  className="cursor-pointer font-semibold text-primary hover:underline"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() => setDeletedCourierUndo(null)}
                  aria-label="Dismiss notice"
                  className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                  <MdClose className="size-4" />
                </button>
              </div>
            </div>
          )}

          {/* Inline Add / Edit Courier Panel */}
          {courierEditorMode && (
            <form
              onSubmit={handleCourierSubmit}
              className="border-b border-[#eff2f6] bg-[#f8f9fb] px-5 py-4 sm:px-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[#141820]">
                  {courierEditorMode === "add"
                    ? "New Courier / Dispatch Rider"
                    : "Edit Courier Contact"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCourierEditorMode(null);
                    setEditingCourierId(null);
                  }}
                  className="cursor-pointer text-[12px] font-medium text-muted-foreground hover:text-foreground"
                >
                  Cancel
                </button>
              </div>

              {courierFormError && (
                <p className="mt-2 rounded-[3px] bg-[#fee2e2] px-3 py-1.5 text-[12px] font-medium text-[#c83232]">
                  {courierFormError}
                </p>
              )}

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="cour-name"
                    className="block text-[11.5px] font-semibold text-[#343b46]"
                  >
                    Name
                  </label>
                  <input
                    id="cour-name"
                    type="text"
                    value={courierForm.name}
                    onChange={(e) =>
                      setCourierForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="e.g. Kofi Motorbike Express"
                    className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cour-phone"
                    className="block text-[11.5px] font-semibold text-[#343b46]"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="cour-phone"
                    type="text"
                    value={courierForm.phoneWhatsapp}
                    onChange={(e) =>
                      setCourierForm((prev) => ({
                        ...prev,
                        phoneWhatsapp: e.target.value,
                      }))
                    }
                    placeholder="+233 24 000 0000"
                    className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[12px] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cour-coverage"
                    className="block text-[11.5px] font-semibold text-[#343b46]"
                  >
                    Coverage Area
                  </label>
                  <input
                    id="cour-coverage"
                    type="text"
                    value={courierForm.coverageArea}
                    onChange={(e) =>
                      setCourierForm((prev) => ({
                        ...prev,
                        coverageArea: e.target.value,
                      }))
                    }
                    placeholder="e.g. Accra Metro & Tema"
                    className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cour-notes"
                    className="block text-[11.5px] font-semibold text-[#343b46]"
                  >
                    Notes
                  </label>
                  <input
                    id="cour-notes"
                    type="text"
                    value={courierForm.notes}
                    onChange={(e) =>
                      setCourierForm((prev) => ({
                        ...prev,
                        notes: e.target.value,
                      }))
                    }
                    placeholder="Cutoff times, terminal, or account #"
                    className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex h-8.5 cursor-pointer items-center rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
                >
                  {courierEditorMode === "add"
                    ? "Save Courier"
                    : "Update Courier"}
                </button>
              </div>
            </form>
          )}

          {/* Compact Courier Directory List */}
          <ul className="divide-y divide-[#eff2f6]">
            {couriers.map((courier) => (
              <li
                key={courier.id}
                className="flex flex-col justify-between gap-3 px-5 py-3.5 transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f8f9fb] sm:px-6 lg:flex-row lg:items-center"
              >
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3 lg:gap-4">
                  <div>
                    <p className="text-[13px] font-semibold text-[#141820]">
                      {courier.name}
                    </p>
                    <div className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[12px] text-[#343b46]">
                      <MdPhone className="size-3.5 text-primary" />
                      <span>{courier.phoneWhatsapp}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyCourierPhone(courier)}
                        aria-label={`Copy ${courier.name} number`}
                        className="inline-flex cursor-pointer items-center rounded-[2px] bg-[#f3f5f8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4a5260] hover:bg-primary/10 hover:text-primary"
                      >
                        {copiedCourierId === courier.id ? (
                          "Copied"
                        ) : (
                          <MdContentCopy className="size-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Coverage Area
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-[#2b313b]">
                      {courier.coverageArea}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      Dispatch Notes
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">
                      {courier.notes || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5 self-end lg:self-center">
                  <button
                    type="button"
                    onClick={() => openEditCourierEditor(courier)}
                    className="inline-flex h-7.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[12px] font-semibold text-[#2b313b] hover:border-primary hover:text-primary"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourier(courier)}
                    aria-label={`Remove ${courier.name}`}
                    className="inline-flex size-7.5 cursor-pointer items-center justify-center rounded-[3px] text-[#6e7785] hover:bg-[#fee2e2] hover:text-[#d9383a]"
                  >
                    <MdDeleteOutline className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* RIGHT-SIDE SLIDE-OVER DRAWER: CREATE / EDIT DELIVERY ZONE */}
      {drawerMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            drawerMode === "add"
              ? "Create Delivery Zone"
              : "Edit Delivery Zone"
          }
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            onClick={() => {
              setDrawerMode(null);
              setConfirmDrawerDelete(false);
            }}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-dvh w-full max-w-[500px] flex-col justify-between overflow-y-auto border-l border-[#e3e7ef] bg-surface shadow-2xl">
            <form
              id="delivery-zone-drawer-form"
              onSubmit={handleZoneDrawerSubmit}
              className="flex flex-1 flex-col justify-between"
            >
              <div className="p-5 sm:p-6">
                {/* Drawer Header */}
                <div className="flex items-start justify-between gap-4 border-b border-[#eff2f6] pb-4">
                  <div>
                    <span className="font-mono text-[10.5px] font-semibold tracking-[0.12em] text-primary uppercase">
                      {drawerMode === "add"
                        ? "New Checkout Rate"
                        : "Zone Configuration"}
                    </span>
                    <h3 className="mt-0.5 text-[18px] font-semibold text-[#141820]">
                      {drawerMode === "add"
                        ? "Create Delivery Zone"
                        : "Edit Delivery Zone"}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDrawerMode(null);
                      setConfirmDrawerDelete(false);
                    }}
                    aria-label="Close delivery zone drawer"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
                  >
                    <MdClose className="size-5" />
                  </button>
                </div>

                {zoneFormError && (
                  <p className="mt-4 rounded-[3px] bg-[#fee2e2] px-3 py-2 text-[12px] font-medium text-[#c83232]">
                    {zoneFormError}
                  </p>
                )}

                <div className="mt-5 flex flex-col gap-4">
                  {/* Zone Name & Regional Scope */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1fr_170px]">
                    <div>
                      <label
                        htmlFor="zone-name"
                        className="block text-[12px] font-semibold text-[#141820]"
                      >
                        Zone Name
                      </label>
                      <input
                        id="zone-name"
                        type="text"
                        value={zoneForm.name}
                        onChange={(e) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        placeholder="e.g. Accra Metro"
                        className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="zone-scope"
                        className="block text-[12px] font-semibold text-[#141820]"
                      >
                        Region Group
                      </label>
                      <select
                        id="zone-scope"
                        value={zoneForm.scope}
                        onChange={(e) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            scope: e.target.value as DeliveryZoneScope,
                          }))
                        }
                        className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                      >
                        <option value="Greater Accra">Greater Accra</option>
                        <option value="Regional Ghana">Regional Ghana</option>
                        <option value="International">International</option>
                      </select>
                    </div>
                  </div>

                  {/* Areas / Cities Covered (Tag + Comma-separated Input) */}
                  <div>
                    <label
                      htmlFor="zone-areas-input"
                      className="block text-[12px] font-semibold text-[#141820]"
                    >
                      Areas / Cities Covered
                    </label>
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                      Type neighborhoods or cities separated by commas and press
                      Enter.
                    </p>

                    <div className="mt-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface p-2 focus-within:border-primary">
                      {zoneForm.areas.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {zoneForm.areas.map((area) => (
                            <span
                              key={area}
                              className="inline-flex items-center gap-1 rounded-[2px] border border-primary/25 bg-primary/[0.06] px-2 py-0.5 text-[12px] font-medium text-primary"
                            >
                              <span>{area}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${area}`}
                                onClick={() =>
                                  setZoneForm((prev) => ({
                                    ...prev,
                                    areas: prev.areas.filter((a) => a !== area),
                                  }))
                                }
                                className="cursor-pointer text-primary/75 hover:text-primary"
                              >
                                <MdClose className="size-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <input
                          id="zone-areas-input"
                          type="text"
                          value={zoneForm.areaDraft}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.endsWith(",")) {
                              commitAreaDraftTokens(val);
                            } else {
                              setZoneForm((prev) => ({
                                ...prev,
                                areaDraft: val,
                              }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitAreaDraftTokens(zoneForm.areaDraft);
                            } else if (
                              e.key === "Backspace" &&
                              zoneForm.areaDraft === "" &&
                              zoneForm.areas.length > 0
                            ) {
                              setZoneForm((prev) => ({
                                ...prev,
                                areas: prev.areas.slice(0, -1),
                              }));
                            }
                          }}
                          placeholder="e.g. East Legon, Cantonments, Osu..."
                          className="h-8 w-full bg-transparent px-1 text-[12.5px] text-[#141820] focus:outline-none"
                        />
                        {zoneForm.areaDraft.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              commitAreaDraftTokens(zoneForm.areaDraft)
                            }
                            className="shrink-0 cursor-pointer rounded-[2px] bg-[#f3f5f8] px-2.5 py-1 text-[11.5px] font-semibold text-primary hover:bg-primary/10"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Flat Delivery Fee (GHS) & Estimated Delivery Window */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="zone-fee-ghs"
                        className="block text-[12px] font-semibold text-[#141820]"
                      >
                        Flat Delivery Fee (GHS)
                      </label>
                      <div className="mt-1 flex h-9.5 items-center overflow-hidden rounded-[3px] border border-[#dfe4ed] bg-surface focus-within:border-primary">
                        <span className="border-r border-[#eff2f6] bg-[#f4f6f9] px-2.5 py-2 font-mono text-[11.5px] font-semibold text-[#4a5260]">
                          GHS
                        </span>
                        <input
                          id="zone-fee-ghs"
                          type="number"
                          step="0.01"
                          min="0"
                          value={zoneForm.feeGhs}
                          onChange={(e) =>
                            setZoneForm((prev) => ({
                              ...prev,
                              feeGhs: e.target.value,
                            }))
                          }
                          className="h-full w-full bg-transparent px-2.5 font-mono text-[13px] font-semibold text-[#141820] tabular-nums focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="zone-window"
                        className="block text-[12px] font-semibold text-[#141820]"
                      >
                        Estimated Delivery Window
                      </label>
                      <input
                        id="zone-window"
                        type="text"
                        value={zoneForm.estimatedWindow}
                        onChange={(e) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            estimatedWindow: e.target.value,
                          }))
                        }
                        placeholder="e.g. 1–2 business days"
                        className="mt-1 h-9.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[12.5px] text-[#141820] focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Quick Window Presets */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {WINDOW_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setZoneForm((prev) => ({
                            ...prev,
                            estimatedWindow: preset,
                          }))
                        }
                        className={`cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[11px] transition-colors ${
                          zoneForm.estimatedWindow === preset
                            ? "border-primary bg-primary/8 font-semibold text-primary"
                            : "border-[#e4e8f0] bg-[#f6f8fb] text-[#4a5260] hover:border-primary/50"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  {/* Courier / Rider Contact (Optional) */}
                  <div className="rounded-[4px] border border-[#eff2f6] bg-[#fafbfc] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#141820]">
                        Courier / Rider Contact{" "}
                        <span className="font-normal text-muted-foreground">
                          (optional)
                        </span>
                      </span>

                      {couriers.length > 0 && (
                        <select
                          aria-label="Quick-fill from saved courier contacts"
                          value=""
                          onChange={(e) => {
                            const match = couriers.find(
                              (c) => c.id === e.target.value,
                            );
                            if (match) {
                              setZoneForm((prev) => ({
                                ...prev,
                                courierName: match.name,
                                courierPhone: match.phoneWhatsapp,
                              }));
                            }
                          }}
                          className="h-7 rounded-[2px] border border-[#dfe4ed] bg-surface px-2 text-[11px] font-medium text-[#343b46] focus:border-primary focus:outline-none"
                        >
                          <option value="">Fill from saved couriers...</option>
                          {couriers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={zoneForm.courierName}
                        onChange={(e) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            courierName: e.target.value,
                          }))
                        }
                        placeholder="Rider or courier name"
                        aria-label="Courier or rider name"
                        className="h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[12.5px] focus:border-primary focus:outline-none"
                      />
                      <input
                        type="text"
                        value={zoneForm.courierPhone}
                        onChange={(e) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            courierPhone: e.target.value,
                          }))
                        }
                        placeholder="+233 24 000 0000"
                        aria-label="Courier phone or WhatsApp"
                        className="h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12px] focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Toggles: Free Delivery Eligible + Active Status */}
                  <div className="divide-y divide-[#eff2f6] rounded-[4px] border border-[#e6eaf0] bg-surface">
                    <div className="flex items-center justify-between gap-4 p-3.5">
                      <div>
                        <p className="text-[13px] font-semibold text-[#141820]">
                          Free Delivery Eligible
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          Waive this fee when basket reaches GHS{" "}
                          {savedRules.freeDeliveryThresholdGhs.toLocaleString()}
                          .
                        </p>
                      </div>
                      <EditorialSwitch
                        checked={zoneForm.freeDeliveryEligible}
                        ariaLabel="Free delivery threshold eligible"
                        onChange={(val) =>
                          setZoneForm((prev) => ({
                            ...prev,
                            freeDeliveryEligible: val,
                          }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between gap-4 p-3.5">
                      <div>
                        <p className="text-[13px] font-semibold text-[#141820]">
                          Active at Checkout
                        </p>
                        <p className="text-[11.5px] text-muted-foreground">
                          Show this zone rate to shoppers during checkout.
                        </p>
                      </div>
                      <EditorialSwitch
                        checked={zoneForm.active}
                        ariaLabel="Zone active at checkout"
                        onChange={(val) =>
                          setZoneForm((prev) => ({ ...prev, active: val }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sticky Drawer Footer + Inline Delete Confirmation Step */}
              <div className="sticky bottom-0 border-t border-[#eff2f6] bg-surface px-5 py-4 sm:px-6">
                {drawerMode === "edit" &&
                editingZoneRecord &&
                confirmDrawerDelete ? (
                  <div className="flex flex-col gap-3 rounded-[3px] border border-[#f8caca] bg-[#fff5f5] p-3">
                    <p className="text-[12.5px] font-medium text-[#991b1b]">
                      Delete{" "}
                      <strong className="font-semibold">
                        {editingZoneRecord.name}
                      </strong>
                      ? Shoppers in these areas will no longer match this
                      shipping rate.
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDrawerDelete(false)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12px] font-semibold text-[#343b46] hover:border-[#141820]"
                      >
                        Keep Zone
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteZone(editingZoneRecord)}
                        className="inline-flex h-8 cursor-pointer items-center rounded-[3px] bg-[#d9383a] px-3 text-[12px] font-semibold text-white hover:bg-[#b92b2d]"
                      >
                        Confirm Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      {drawerMode === "edit" && editingZoneRecord && (
                        <button
                          type="button"
                          onClick={() => setConfirmDrawerDelete(true)}
                          className="cursor-pointer text-[12.5px] font-semibold text-[#d9383a] hover:underline"
                        >
                          Delete Zone
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDrawerMode(null);
                          setConfirmDrawerDelete(false);
                        }}
                        className="inline-flex h-9 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750] hover:border-[#141820]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] hover:bg-[#054aa3]"
                      >
                        {drawerMode === "add" ? "Create Zone" : "Save Zone"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </aside>
        </div>
      )}
    </AdminShell>
  );
}
