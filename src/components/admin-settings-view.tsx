"use client";

import {
  createColumnHelper,
  createSortedRowModel,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type RowSelectionState,
  type SortingState,
} from "@tanstack/react-table";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  MdAdd,
  MdArrowDownward,
  MdArrowUpward,
  MdCheck,
  MdClose,
  MdLocationOn,
  MdMoreVert,
  MdOutlineFileDownload,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
  MdRemove,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import {
  INITIAL_BILLING_HISTORY,
  INITIAL_SAVED_CARDS,
  INITIAL_TEAM_MEMBERS,
  SETTINGS_TABS,
  type BillingHistoryRecord,
  type BillingInvoiceStatus,
  type SavedBillingCard,
  type SettingsTabId,
  type TeamMemberSetting,
} from "@/data/admin-settings";

const OrderLocationMap = dynamic(
  () => import("@/components/order-location-map"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[310px] w-full items-center justify-center rounded-[4px] border border-[#dfe4ed] bg-[#f3f5f8] font-mono text-[12px] text-muted-foreground">
        Loading customer MapTiler pin...
      </div>
    ),
  },
);

const billingTableFeatures = tableFeatures({
  rowSelectionFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
  },
});

const columnHelper = createColumnHelper<
  typeof billingTableFeatures,
  BillingHistoryRecord
>();

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)} / ${digits.slice(2)}`;
}

function CardNetworkBrandMark({ cardNumber }: { cardNumber: string }) {
  const trimmed = cardNumber.replace(/\s+/g, "");
  if (trimmed.startsWith("4")) {
    return (
      <span className="inline-flex h-5 items-center justify-center rounded-[2px] bg-[#1a1f71] px-1.5 font-mono text-[10px] font-bold tracking-wider text-white">
        VISA
      </span>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 18"
      className="h-4.5 w-7 shrink-0"
    >
      <circle cx="10" cy="9" r="7.5" fill="#EB001B" />
      <circle cx="18" cy="9" r="7.5" fill="#F79E1B" fillOpacity="0.88" />
    </svg>
  );
}

function InvoiceStatusBadge({ status }: { status: BillingInvoiceStatus }) {
  const styles: Record<BillingInvoiceStatus, string> = {
    Pending: "bg-[#e6f7ee] text-[#15803d]",
    Paid: "bg-primary/10 text-primary",
    Cancelled: "bg-[#fde8e4] text-[#b93829]",
    Refund: "bg-[#dff7f3] text-[#0f766e]",
  };

  return (
    <span
      className={`inline-flex items-center rounded-[3px] px-2.5 py-1 text-[11.5px] leading-none font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  );
}

interface BillingCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  ariaLabel: string;
  onChange: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

function BillingCheckbox({
  checked,
  indeterminate = false,
  ariaLabel,
  onChange,
}: BillingCheckboxProps) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={ariaLabel}
      onClick={onChange}
      className={`inline-flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[3px] border transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
        active
          ? "border-primary bg-primary/[0.08] text-primary"
          : "border-[#d4dbe6] bg-surface hover:border-primary/70"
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

export function AdminSettingsView() {
  // Default active tab is "Billings" matching the reference screenshot
  const [activeTab, setActiveTab] = useState<SettingsTabId>("Billings");

  // Billings Tab: Saved cards + active card editor
  const [cards, setCards] = useState<SavedBillingCard[]>(() => [
    ...INITIAL_SAVED_CARDS,
  ]);
  const [activeCardId, setActiveCardId] = useState<string>(
    INITIAL_SAVED_CARDS[0].id,
  );
  const [showCvv, setShowCvv] = useState(false);

  // Billings Tab: Contact email preference
  const [invoiceEmailMode, setInvoiceEmailMode] = useState<
    "existing" | "custom"
  >("existing");
  const [existingEmail, setExistingEmail] = useState(
    "olivia.mensah@dsmocks.com",
  );
  const [alternateInvoiceEmail, setAlternateInvoiceEmail] = useState(
    "finance@dsmocks.com",
  );

  // Billings Tab: Billing History Table + Row 3 pre-selected matching screenshot
  const [billingHistory, setBillingHistory] = useState<BillingHistoryRecord[]>(
    () => [...INITIAL_BILLING_HISTORY],
  );
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({
    "inv-3": true,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [inspectedRecord, setInspectedRecord] =
    useState<BillingHistoryRecord | null>(null);

  // Other Settings Tabs State (so all 8 tabs are genuinely interactive)
  const [adminFullName, setAdminFullName] = useState("Olivia Mensah");
  const [adminTitle, setAdminTitle] = useState(
    "Store Admin & Lead Merchandiser",
  );
  const [atelierBio, setAtelierBio] = useState(
    "Curating hand-loomed northern Ghanaian batakari, ceremonial fugu, and tailored contemporary cotton silhouettes from Tamale and Bolgatanga collectives.",
  );
  const [atelierTimezone, setAtelierTimezone] = useState(
    "Africa/Accra (GMT +00:00)",
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMemberSetting[]>(() => [
    ...INITIAL_TEAM_MEMBERS,
  ]);
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [activePlan, setActivePlan] = useState<
    "Atelier Growth" | "Enterprise Heritage"
  >("Atelier Growth");
  const [senderName, setSenderName] = useState("D smocks Cantonments Atelier");
  const [replyToEmail, setReplyToEmail] = useState("support@dsmocks.com");
  const [notifyNewOrders, setNotifyNewOrders] = useState(true);
  const [notifyLowStock, setNotifyLowStock] = useState(true);
  const [notifyPayouts, setNotifyPayouts] = useState(true);
  const [notifyWhatsappDispatch, setNotifyWhatsappDispatch] = useState(true);

  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  const currentCard = useMemo(
    () => cards.find((c) => c.id === activeCardId) ?? cards[0],
    [cards, activeCardId],
  );

  useEffect(() => {
    if (!openRowMenuId && !inspectedRecord) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        openRowMenuId &&
        rootRef.current &&
        !(event.target as HTMLElement).closest("[data-settings-popover]")
      ) {
        setOpenRowMenuId(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (inspectedRecord) {
          setInspectedRecord(null);
        } else {
          setOpenRowMenuId(null);
        }
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openRowMenuId, inspectedRecord]);

  useEffect(() => {
    if (!savedBanner) return;
    const timer = window.setTimeout(() => setSavedBanner(null), 2800);
    return () => window.clearTimeout(timer);
  }, [savedBanner]);

  const updateActiveCardField = (
    field: keyof Pick<
      SavedBillingCard,
      "holderName" | "cardNumber" | "expiry" | "cvv"
    >,
    value: string,
  ) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === currentCard.id
          ? {
              ...c,
              [field]: value,
              brand:
                field === "cardNumber" && value.trim().startsWith("4")
                  ? "visa"
                  : field === "cardNumber"
                    ? "mastercard"
                    : c.brand,
            }
          : c,
      ),
    );
  };

  const handleAddAnotherCard = () => {
    const nextIdx = cards.length + 1;
    const newCard: SavedBillingCard = {
      id: `card-${nextIdx}`,
      brand: nextIdx % 2 === 0 ? "visa" : "mastercard",
      holderName: adminFullName,
      cardNumber: nextIdx % 2 === 0 ? "4532 8810 4920 1104" : "",
      expiry: "08 / 2029",
      cvv: "",
      isPrimary: false,
    };
    setCards((prev) => [...prev, newCard]);
    setActiveCardId(newCard.id);
    setSavedBanner(`Added Card #${nextIdx} — enter card details on the right`);
  };

  const handleExportSingleInvoice = useCallback(
    (record: BillingHistoryRecord) => {
      const csv = [
        "Invoice,Order Ref,Buyer,Date,Amount (GBP),Status,Tracking,Address,Latitude,Longitude",
        `"${record.invoiceTitle}",${record.orderReference},"${record.buyerName}","${record.date}",${record.amountGbp},${record.status},${record.trackingCode},"${record.deliveryPin.address}, ${record.deliveryPin.city}",${record.deliveryPin.lat},${record.deliveryPin.lng}`,
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${record.trackingCode.toLowerCase()}-invoice.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setOpenRowMenuId(null);
      setSavedBanner(`Downloaded invoice ${record.trackingCode}`);
    },
    [],
  );

  const handleCopyTracking = useCallback((trackingCode: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(trackingCode);
    }
    setOpenRowMenuId(null);
    setSavedBanner(`Copied tracking number ${trackingCode}`);
  }, []);

  const handleDeleteInvoice = useCallback((id: string) => {
    setBillingHistory((prev) => prev.filter((item) => item.id !== id));
    setOpenRowMenuId(null);
  }, []);

  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          header: ({ table: tbl }) => (
            <BillingCheckbox
              checked={tbl.getIsAllRowsSelected()}
              indeterminate={tbl.getIsSomeRowsSelected()}
              ariaLabel="Select all billing invoices"
              onChange={(e) => tbl.getToggleAllRowsSelectedHandler()(e)}
            />
          ),
          cell: ({ row }) => (
            <BillingCheckbox
              checked={row.getIsSelected()}
              ariaLabel={`Select ${row.original.invoiceTitle}`}
              onChange={(e) => row.getToggleSelectedHandler()(e)}
            />
          ),
        }),
        columnHelper.accessor("invoiceTitle", {
          header: "Invoice",
          sortFn: "alphanumeric",
          cell: (info) => {
            const rec = info.row.original;
            return (
              <button
                type="button"
                onClick={() => setInspectedRecord(rec)}
                className="cursor-pointer text-left text-[13.5px] font-semibold text-[#141820] transition-colors hover:text-primary"
              >
                {info.getValue()}
              </button>
            );
          },
        }),
        columnHelper.accessor("date", {
          header: "Date",
          sortFn: "alphanumeric",
          cell: (info) => (
            <span className="text-[13px] text-[#5c6574]">
              {info.getValue()}
            </span>
          ),
        }),
        columnHelper.accessor("amountGbp", {
          header: "Amount",
          sortFn: "basic",
          cell: (info) => (
            <span className="font-mono text-[13px] font-medium text-[#5c6574] tabular-nums">
              £{info.getValue().toLocaleString("en-GB")}
            </span>
          ),
        }),
        columnHelper.accessor("status", {
          header: "Status",
          sortFn: "alphanumeric",
          cell: (info) => <InvoiceStatusBadge status={info.getValue()} />,
        }),
        columnHelper.accessor("trackingCode", {
          header: "Tracking & Address",
          sortFn: "alphanumeric",
          cell: (info) => {
            const rec = info.row.original;
            return (
              <button
                type="button"
                onClick={() => setInspectedRecord(rec)}
                title="View order details & MapTiler delivery pin"
                className="group flex cursor-pointer flex-col text-left focus-visible:outline-none"
              >
                <span className="font-mono text-[12.5px] font-semibold text-[#24518c] transition-colors group-hover:text-primary group-hover:underline">
                  {rec.trackingCode}
                </span>
                <span className="mt-0.5 text-[11.5px] text-[#7a8394]">
                  {rec.addressShort}
                </span>
              </button>
            );
          },
        }),
        columnHelper.display({
          id: "actions",
          header: "",
          cell: (info) => {
            const rec = info.row.original;
            const isMenuOpen = openRowMenuId === rec.id;

            return (
              <div
                data-settings-popover
                className="relative flex items-center justify-end"
              >
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  aria-label={`More actions for ${rec.invoiceTitle}`}
                  onClick={() =>
                    setOpenRowMenuId((prev) =>
                      prev === rec.id ? null : rec.id,
                    )
                  }
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] transition-colors ${
                    isMenuOpen
                      ? "bg-primary/10 text-primary"
                      : "text-[#8b94a3] hover:bg-[#f3f5f8] hover:text-[#141820]"
                  }`}
                >
                  <MdMoreVert className="size-4.5" />
                </button>

                {isMenuOpen && (
                  <div
                    role="menu"
                    className="absolute top-full right-0 z-30 mt-1 w-52 origin-top-right rounded-[4px] border border-[#e3e7ef] bg-surface p-1 shadow-[0_14px_32px_-8px_rgba(15,23,42,0.18)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setInspectedRecord(rec);
                        setOpenRowMenuId(null);
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-semibold text-primary transition-colors hover:bg-primary/8"
                    >
                      <span>View Order Details</span>
                      <MdLocationOn className="size-4" />
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleExportSingleInvoice(rec)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                    >
                      Download Invoice CSV
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleCopyTracking(rec.trackingCode)}
                      className="flex w-full cursor-pointer items-center rounded-[3px] px-2.5 py-1.5 text-left text-[12.5px] font-medium text-[#141820] hover:bg-background hover:text-primary"
                    >
                      Copy Tracking Code
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleDeleteInvoice(rec.id)}
                      className="mt-0.5 flex w-full cursor-pointer items-center border-t border-[#eff2f6] px-2.5 pt-2 pb-1.5 text-left text-[12.5px] font-medium text-[#d9383a] hover:opacity-80"
                    >
                      Remove Entry
                    </button>
                  </div>
                )}
              </div>
            );
          },
        }),
      ]),
    [
      openRowMenuId,
      handleExportSingleInvoice,
      handleCopyTracking,
      handleDeleteInvoice,
    ],
  );

  const table = useTable({
    features: billingTableFeatures,
    columns,
    data: billingHistory,
    getRowId: (row) => row.id,
    state: {
      rowSelection,
      sorting,
    },
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
  });

  const selectedCount = useMemo(
    () => Object.keys(rowSelection).filter((k) => rowSelection[k]).length,
    [rowSelection],
  );

  const handleSaveSettings = () => {
    setSavedBanner(`Saved ${activeTab} settings`);
  };

  return (
    <AdminShell activeSection="Settings">
      <div
        ref={rootRef}
        className="rounded-[4px] border border-[#e6eaf0] bg-surface p-6 sm:p-8"
      >
        {/* TOP PAGE HEADER */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eff2f6] pb-5">
          <div>
            <h2 className="text-[26px] leading-tight font-bold tracking-[-0.025em] text-[#141820] sm:text-[28px]">
              Settings
            </h2>
            <p className="mt-1 text-[13.5px] text-[#7a8394]">
              Manage your account settings and preferences.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {savedBanner && (
              <span className="inline-flex items-center gap-1.5 rounded-[3px] bg-[#e6f7ee] px-3 py-1.5 text-[12px] font-semibold text-[#15803d]">
                <MdCheck className="size-3.5" />
                <span>{savedBanner}</span>
              </span>
            )}

            <button
              type="button"
              onClick={handleSaveSettings}
              className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              Save Changes
            </button>
          </div>
        </div>

        {/* 8-TAB NAVIGATION STRIP */}
        <div className="mt-5 overflow-x-auto">
          <div
            role="tablist"
            aria-label="Account settings tabs"
            className="inline-flex min-w-full items-center gap-1 rounded-[3px] bg-[#f7f8fa] px-2 pt-1.5 sm:min-w-0"
          >
            {SETTINGS_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab)}
                  className={`shrink-0 cursor-pointer rounded-t-[3px] px-4 py-2.5 text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                    isActive
                      ? "border-b-2 border-primary bg-surface font-semibold text-[#141820] shadow-[0_-1px_3px_rgba(15,23,42,0.03)]"
                      : "border-b-2 border-transparent font-medium text-[#8b94a3] hover:text-[#141820]"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 5 (DEFAULT): BILLINGS — EXACT REFERENCE WORKSPACE */}
        {activeTab === "Billings" && (
          <div className="mt-7 flex flex-col">
            {/* Block 1: Payment Method Header */}
            <div className="border-b border-[#eff2f6] pb-4">
              <h3 className="text-[15.5px] font-semibold text-[#141820]">
                Payment Method
              </h3>
              <p className="mt-0.5 text-[13px] text-[#7a8394]">
                Update your billing details and address.
              </p>
            </div>

            {/* Block 2: Card Details (2-Column Editorial Split) */}
            <div className="flex flex-col gap-6 border-b border-[#eff2f6] py-6 lg:flex-row lg:items-start lg:gap-12">
              {/* Left Description + "+ Add another card" */}
              <div className="w-full shrink-0 lg:w-[300px]">
                <h4 className="text-[14.5px] font-semibold text-[#141820]">
                  Card Details
                </h4>
                <p className="mt-0.5 text-[12.5px] text-[#7a8394]">
                  Update your billing details and address.
                </p>

                <button
                  type="button"
                  onClick={handleAddAnotherCard}
                  className="mt-4 inline-flex h-10 cursor-pointer items-center gap-2 rounded-[3px] border border-[#e6eaf0] bg-[#f7f8fa] px-4 text-[13px] font-medium text-[#141820] transition-[transform,border-color,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:bg-surface [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                >
                  <MdAdd className="size-4" />
                  <span>Add another card</span>
                </button>

                {cards.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {cards.map((c, idx) => {
                      const selected = c.id === currentCard.id;
                      const last4 =
                        c.cardNumber.replace(/\s+/g, "").slice(-4) || "New";
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setActiveCardId(c.id)}
                          className={`cursor-pointer rounded-[2px] border px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                            selected
                              ? "border-primary bg-primary/8 text-primary"
                              : "border-[#dfe4ed] bg-surface text-[#5c6574] hover:border-primary/50"
                          }`}
                        >
                          Card {idx + 1} ({last4})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right 2×2 Card Form Grid */}
              <div className="grid w-full max-w-[590px] flex-1 grid-cols-1 gap-4 sm:grid-cols-[1.65fr_1fr]">
                {/* Top-Left: Name on your Card */}
                <div>
                  <label
                    htmlFor="billing-card-name"
                    className="block text-[12.5px] font-medium text-[#343b46]"
                  >
                    Name on your Card
                  </label>
                  <input
                    id="billing-card-name"
                    type="text"
                    value={currentCard.holderName}
                    onChange={(e) =>
                      updateActiveCardField("holderName", e.target.value)
                    }
                    placeholder="Olivia Mensah"
                    className="mt-1.5 h-11 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13.5px] font-medium text-[#141820] transition-colors focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Top-Right: Expiry */}
                <div>
                  <label
                    htmlFor="billing-card-expiry"
                    className="block text-[12.5px] font-medium text-[#343b46]"
                  >
                    Expiry
                  </label>
                  <input
                    id="billing-card-expiry"
                    type="text"
                    value={currentCard.expiry}
                    onChange={(e) =>
                      updateActiveCardField(
                        "expiry",
                        formatExpiryInput(e.target.value),
                      )
                    }
                    placeholder="02 / 2028"
                    className="mt-1.5 h-11 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 font-mono text-[13.5px] font-medium text-[#141820] tabular-nums transition-colors focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Bottom-Left: Card Number with Mastercard / Visa Badge */}
                <div>
                  <label
                    htmlFor="billing-card-number"
                    className="block text-[12.5px] font-medium text-[#343b46]"
                  >
                    Card Number
                  </label>
                  <div className="mt-1.5 flex h-11 items-center gap-2.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 transition-colors focus-within:border-primary">
                    <CardNetworkBrandMark
                      cardNumber={currentCard.cardNumber}
                    />
                    <input
                      id="billing-card-number"
                      type="text"
                      inputMode="numeric"
                      value={currentCard.cardNumber}
                      onChange={(e) =>
                        updateActiveCardField(
                          "cardNumber",
                          formatCardNumberInput(e.target.value),
                        )
                      }
                      placeholder="8269 9620 9292 2538"
                      className="h-full w-full bg-transparent font-mono text-[13.5px] font-medium text-[#141820] tabular-nums focus:outline-none"
                    />
                  </div>
                </div>

                {/* Bottom-Right: CVV */}
                <div>
                  <label
                    htmlFor="billing-card-cvv"
                    className="block text-[12.5px] font-medium text-[#343b46]"
                  >
                    CVV
                  </label>
                  <div className="mt-1.5 flex h-11 items-center justify-between gap-2 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 transition-colors focus-within:border-primary">
                    <input
                      id="billing-card-cvv"
                      type={showCvv ? "text" : "password"}
                      inputMode="numeric"
                      maxLength={4}
                      value={currentCard.cvv}
                      onChange={(e) =>
                        updateActiveCardField(
                          "cvv",
                          e.target.value.replace(/\D/g, "").slice(0, 4),
                        )
                      }
                      placeholder="••••"
                      className="h-full w-full bg-transparent font-mono text-[14px] tracking-widest text-[#141820] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCvv((prev) => !prev)}
                      aria-label={showCvv ? "Hide CVV" : "Show CVV"}
                      className="cursor-pointer text-[#8b94a3] hover:text-[#141820]"
                    >
                      {showCvv ? (
                        <MdOutlineVisibilityOff className="size-4" />
                      ) : (
                        <MdOutlineVisibility className="size-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Block 3: Contact email (2-Column Split) */}
            <div className="flex flex-col gap-5 border-b border-[#eff2f6] py-6 lg:flex-row lg:items-start lg:gap-12">
              <div className="w-full shrink-0 lg:w-[300px]">
                <h4 className="text-[14.5px] font-semibold text-[#141820]">
                  Contact email
                </h4>
                <p className="mt-0.5 text-[12.5px] text-[#7a8394]">
                  Where should invoices be sent?
                </p>
              </div>

              <div
                role="radiogroup"
                aria-label="Invoice delivery email"
                className="flex w-full max-w-[590px] flex-col gap-3.5"
              >
                {/* Option 1: Send to the existing email */}
                <button
                  type="button"
                  role="radio"
                  aria-checked={invoiceEmailMode === "existing"}
                  onClick={() => setInvoiceEmailMode("existing")}
                  className="flex cursor-pointer items-start gap-3 text-left focus-visible:outline-none"
                >
                  <span
                    className={`mt-0.5 inline-flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      invoiceEmailMode === "existing"
                        ? "border-primary bg-surface"
                        : "border-[#cfd6e2] bg-[#e9edf4]"
                    }`}
                  >
                    {invoiceEmailMode === "existing" && (
                      <span className="size-2 rounded-full bg-primary" />
                    )}
                  </span>

                  <span className="flex flex-col">
                    <span className="text-[13.5px] font-semibold text-[#141820]">
                      Send to the existing email
                    </span>
                    <span className="mt-0.5 text-[12.5px] text-[#7a8394]">
                      {existingEmail}
                    </span>
                  </span>
                </button>

                {/* Option 2: Add another email address */}
                <div>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={invoiceEmailMode === "custom"}
                    onClick={() => setInvoiceEmailMode("custom")}
                    className="flex cursor-pointer items-center gap-3 text-left focus-visible:outline-none"
                  >
                    <span
                      className={`inline-flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        invoiceEmailMode === "custom"
                          ? "border-primary bg-surface"
                          : "border-[#d8dee8] bg-[#e9edf4]"
                      }`}
                    >
                      {invoiceEmailMode === "custom" && (
                        <span className="size-2 rounded-full bg-primary" />
                      )}
                    </span>

                    <span className="text-[13.5px] font-semibold text-[#141820]">
                      Add another email address
                    </span>
                  </button>

                  {invoiceEmailMode === "custom" && (
                    <div className="mt-2.5 pl-7.5">
                      <input
                        type="email"
                        value={alternateInvoiceEmail}
                        onChange={(e) =>
                          setAlternateInvoiceEmail(e.target.value)
                        }
                        placeholder="finance@dsmocks.com"
                        aria-label="Secondary invoice email address"
                        className="h-10 w-full max-w-sm rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Block 4: Billing History Table */}
            <div className="pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-[15.5px] font-semibold text-[#141820]">
                    Billing History
                  </h4>
                  <p className="mt-0.5 text-[12.5px] text-[#7a8394]">
                    See the transaction you made
                  </p>
                </div>

                {selectedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstSelected = billingHistory.find(
                        (item) => rowSelection[item.id],
                      );
                      if (firstSelected) {
                        handleExportSingleInvoice(firstSelected);
                      }
                    }}
                    className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12px] font-semibold text-[#141820] transition-colors hover:border-primary hover:text-primary"
                  >
                    <MdOutlineFileDownload className="size-4" />
                    <span>Download Selected ({selectedCount})</span>
                  </button>
                )}
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left">
                  <thead>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <tr
                        key={headerGroup.id}
                        className="bg-[#f4f6fa] text-[12.5px] font-semibold text-[#343b46]"
                      >
                        {headerGroup.headers.map((header) => {
                          const canSort = header.column.getCanSort();
                          const sortedState = header.column.getIsSorted();
                          const isSelect = header.id === "select";
                          const isActions = header.id === "actions";

                          return (
                            <th
                              key={header.id}
                              className={`py-3 font-semibold first:rounded-l-[3px] last:rounded-r-[3px] ${
                                isSelect
                                  ? "w-12 pl-4 pr-2"
                                  : isActions
                                    ? "w-12 pr-4 pl-2 text-right"
                                    : "px-3.5"
                              }`}
                            >
                              {header.isPlaceholder ? null : canSort ? (
                                <button
                                  type="button"
                                  onClick={header.column.getToggleSortingHandler()}
                                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#343b46] transition-colors hover:text-primary"
                                >
                                  <table.FlexRender header={header} />
                                  {sortedState === "asc" ? (
                                    <MdArrowUpward className="size-3.5 text-primary" />
                                  ) : sortedState === "desc" ? (
                                    <MdArrowDownward className="size-3.5 text-primary" />
                                  ) : (
                                    <MdUnfoldMore className="size-3.5 text-[#9aa3b2]" />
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
                    {table.getRowModel().rows.map((row) => {
                      const isChecked = row.getIsSelected();
                      return (
                        <tr
                          key={row.id}
                          className={`transition-colors duration-150 ${
                            isChecked
                              ? "bg-primary/[0.025]"
                              : "[@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#f9fafc]"
                          }`}
                        >
                          {row.getAllCells().map((cell) => {
                            const isSelect = cell.column.id === "select";
                            const isActions = cell.column.id === "actions";

                            return (
                              <td
                                key={cell.id}
                                className={`py-4 align-middle ${
                                  isSelect
                                    ? "w-12 pl-4 pr-2"
                                    : isActions
                                      ? "w-12 pr-4 pl-2 text-right"
                                      : "px-3.5"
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
            </div>
          </div>
        )}

        {/* INTERACTIVE PANELS FOR THE OTHER 7 TABS */}
        {(activeTab === "My details" || activeTab === "Profile") && (
          <div className="mt-7 grid max-w-3xl grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-[3px] bg-[#eeeeef] ring-1 ring-black/[0.08]">
                <Image
                  src="/imgs/products/p-2.jpg"
                  alt={adminFullName}
                  width={112}
                  height={112}
                  sizes="56px"
                  className="h-full w-full object-cover object-[50%_15%]"
                />
              </span>
              <div>
                <p className="text-[14.5px] font-semibold text-[#141820]">
                  {adminFullName}
                </p>
                <p className="text-[12.5px] text-muted-foreground">
                  {adminTitle}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="set-fullname"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Full Name
              </label>
              <input
                id="set-fullname"
                type="text"
                value={adminFullName}
                onChange={(e) => setAdminFullName(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-role"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Role / Title
              </label>
              <input
                id="set-role"
                type="text"
                value={adminTitle}
                onChange={(e) => setAdminTitle(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-email"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Primary Admin Email
              </label>
              <input
                id="set-email"
                type="email"
                value={existingEmail}
                onChange={(e) => setExistingEmail(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="set-tz"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Atelier Timezone
              </label>
              <select
                id="set-tz"
                value={atelierTimezone}
                onChange={(e) => setAtelierTimezone(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] focus:border-primary focus:outline-none"
              >
                <option value="Africa/Accra (GMT +00:00)">
                  Africa/Accra (GMT +00:00)
                </option>
                <option value="Europe/London (GMT / BST)">
                  Europe/London (GMT / BST)
                </option>
                <option value="America/New_York (EST)">
                  America/New_York (EST)
                </option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="set-bio"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Storefront &amp; Atelier Bio
              </label>
              <textarea
                id="set-bio"
                rows={3}
                value={atelierBio}
                onChange={(e) => setAtelierBio(e.target.value)}
                className="mt-1.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface p-3.5 text-[13px] leading-relaxed focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === "Password" && (
          <div className="mt-7 flex max-w-md flex-col gap-4">
            <p className="text-[13px] text-[#7a8394]">
              Update your admin portal password. Use at least 8 characters with
              a mix of letters and numbers.
            </p>
            <div>
              <label
                htmlFor="pw-current"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Current Password
              </label>
              <input
                id="pw-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="pw-new"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                New Password
              </label>
              <input
                id="pw-new"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === "Team" && (
          <div className="mt-7 max-w-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-semibold text-[#141820]">
                  Atelier Team Members ({teamMembers.length})
                </h3>
                <p className="text-[12.5px] text-[#7a8394]">
                  Manage staff access across Accra, Tamale, and international
                  dispatch desks.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="colleague@dsmocks.com"
                  aria-label="Invite team member email"
                  className="h-9.5 w-52 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = newMemberEmail.trim();
                    if (!clean || !clean.includes("@")) return;
                    setTeamMembers((prev) => [
                      ...prev,
                      {
                        id: `tm-${prev.length + 1}`,
                        name: clean.split("@")[0],
                        role: "Atelier Coordinator",
                        email: clean,
                        location: "Accra Studio",
                        active: true,
                      },
                    ]);
                    setNewMemberEmail("");
                    setSavedBanner(`Invited ${clean}`);
                  }}
                  className="inline-flex h-9.5 cursor-pointer items-center rounded-[3px] bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
                >
                  Invite
                </button>
              </div>
            </div>

            <ul className="mt-4 divide-y divide-[#eff2f6] rounded-[4px] border border-[#e6eaf0]">
              {teamMembers.map((tm) => (
                <li
                  key={tm.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#141820]">
                      {tm.name}
                    </p>
                    <p className="text-[12px] text-[#7a8394]">
                      {tm.role} &middot; {tm.email}
                    </p>
                  </div>
                  <span className="rounded-[2px] bg-[#f3f5f8] px-2.5 py-1 font-mono text-[11px] font-medium text-[#343b46]">
                    {tm.location}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeTab === "Plan" && (
          <div className="mt-7 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                {
                  name: "Atelier Growth",
                  price: "£79 / mo",
                  desc: "Unlimited handloom SKUs, Paystack + MoMo settlements, and MapTiler customer pin tracking.",
                },
                {
                  name: "Enterprise Heritage",
                  price: "£199 / mo",
                  desc: "Multi-warehouse Tamale & Accra sync, DHL commercial export manifests, and dedicated SLA.",
                },
              ] as const
            ).map((plan) => {
              const selected = activePlan === plan.name;
              return (
                <button
                  key={plan.name}
                  type="button"
                  onClick={() => setActivePlan(plan.name)}
                  className={`flex cursor-pointer flex-col justify-between rounded-[4px] border p-5 text-left transition-colors ${
                    selected
                      ? "border-primary bg-primary/[0.04]"
                      : "border-[#e6eaf0] bg-surface hover:border-primary/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14.5px] font-semibold text-[#141820]">
                        {plan.name}
                      </span>
                      {selected && (
                        <span className="rounded-[2px] bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground uppercase">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-mono text-[20px] font-bold text-[#141820]">
                      {plan.price}
                    </p>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-[#7a8394]">
                      {plan.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === "Email" && (
          <div className="mt-7 grid max-w-xl grid-cols-1 gap-4">
            <div>
              <label
                htmlFor="em-sender"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Transactional Sender Name
              </label>
              <input
                id="em-sender"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="em-reply"
                className="block text-[12.5px] font-medium text-[#343b46]"
              >
                Customer Reply-To Address
              </label>
              <input
                id="em-reply"
                type="email"
                value={replyToEmail}
                onChange={(e) => setReplyToEmail(e.target.value)}
                className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[13px] focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === "Notifications" && (
          <div className="mt-7 max-w-2xl divide-y divide-[#eff2f6] rounded-[4px] border border-[#e6eaf0]">
            {(
              [
                {
                  label: "New Storefront Orders",
                  desc: "Instant alert whenever a Paystack or Card checkout completes.",
                  checked: notifyNewOrders,
                  toggle: () => setNotifyNewOrders((v) => !v),
                },
                {
                  label: "Northern Atelier Low-Stock Warnings",
                  desc: "Notify when handwoven SKU inventory drops below 15 pieces.",
                  checked: notifyLowStock,
                  toggle: () => setNotifyLowStock((v) => !v),
                },
                {
                  label: "Settlement & Billing Receipts",
                  desc: "Email invoice confirmations when bank or MoMo payouts settle.",
                  checked: notifyPayouts,
                  toggle: () => setNotifyPayouts((v) => !v),
                },
                {
                  label: "Rider WhatsApp Dispatch Updates",
                  desc: "Receive delivery confirmation pings when riders drop off orders.",
                  checked: notifyWhatsappDispatch,
                  toggle: () => setNotifyWhatsappDispatch((v) => !v),
                },
              ] as const
            ).map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-4 p-4"
              >
                <div>
                  <p className="text-[13.5px] font-semibold text-[#141820]">
                    {item.label}
                  </p>
                  <p className="text-[12px] text-[#7a8394]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  onClick={item.toggle}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-[3px] border p-0.5 transition-colors ${
                    item.checked
                      ? "border-primary bg-primary"
                      : "border-[#cfd6e2] bg-[#e5e9f0]"
                  }`}
                >
                  <span
                    className={`inline-block size-4.5 rounded-[2px] bg-surface transition-transform duration-150 ${
                      item.checked ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SLIDE-OVER ORDER / INVOICE DETAILS DRAWER WITH MAPTILER CUSTOMER LOCATION */}
      {inspectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Order and tracking details for ${inspectedRecord.invoiceTitle}`}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            onClick={() => setInspectedRecord(null)}
            className="fixed inset-0 bg-[#141820]/40 backdrop-blur-[2px]"
          />

          <aside className="relative z-10 flex h-dvh w-full max-w-[520px] flex-col justify-between overflow-y-auto border-l border-[#e3e7ef] bg-surface shadow-2xl">
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#eff2f6] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11.5px] font-semibold text-primary">
                      {inspectedRecord.orderReference}
                    </span>
                    <InvoiceStatusBadge status={inspectedRecord.status} />
                  </div>
                  <h3 className="mt-1 text-[18px] font-semibold text-[#141820]">
                    {inspectedRecord.invoiceTitle}
                  </h3>
                  <p className="mt-0.5 font-mono text-[12px] text-muted-foreground">
                    Tracking {inspectedRecord.trackingCode} &middot;{" "}
                    {inspectedRecord.date}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setInspectedRecord(null)}
                  aria-label="Close order details"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <MdClose className="size-5" />
                </button>
              </div>

              {/* MAPTILER SELECTED CUSTOMER LOCATION */}
              <div className="mt-5">
                <OrderLocationMap
                  pin={inspectedRecord.deliveryPin}
                  buyerName={inspectedRecord.buyerName}
                />

                <div className="mt-3 rounded-[4px] border border-[#e6eaf0] bg-[#f8f9fb] p-3.5 text-[12.5px]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#141820]">
                        {inspectedRecord.deliveryPin.address}
                      </p>
                      <p className="text-[#4a5260]">
                        {inspectedRecord.deliveryPin.city},{" "}
                        {inspectedRecord.deliveryPin.region} &middot;{" "}
                        {inspectedRecord.deliveryPin.country}
                      </p>
                    </div>
                    <span className="rounded-[2px] border border-[#dfe4ed] bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-[#343b46]">
                      {inspectedRecord.deliveryPin.postalCode}
                    </span>
                  </div>
                  <p className="mt-2 border-t border-[#e8ecf2] pt-2 text-[12px] text-muted-foreground">
                    <strong className="font-semibold text-[#343b46]">
                      Delivery Note:
                    </strong>{" "}
                    {inspectedRecord.deliveryPin.landmarkNote}
                  </p>
                </div>
              </div>

              {/* Transaction Summary */}
              <dl className="mt-5 grid grid-cols-2 gap-3 text-[12.5px]">
                <div className="rounded-[3px] border border-[#eff2f6] p-3.5">
                  <dt className="text-[11px] text-muted-foreground">
                    Customer
                  </dt>
                  <dd className="mt-0.5 font-semibold text-[#141820]">
                    {inspectedRecord.buyerName}
                  </dd>
                  <dd className="text-[11.5px] text-muted-foreground">
                    {inspectedRecord.buyerEmail}
                  </dd>
                </div>

                <div className="rounded-[3px] border border-[#eff2f6] p-3.5">
                  <dt className="text-[11px] text-muted-foreground">
                    Invoice Amount
                  </dt>
                  <dd className="mt-0.5 font-mono text-[18px] font-bold text-primary tabular-nums">
                    £{inspectedRecord.amountGbp.toLocaleString("en-GB")}
                  </dd>
                  <dd className="font-mono text-[11px] text-muted-foreground">
                    Card •••• {currentCard.cardNumber.slice(-4) || "2538"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[#eff2f6] bg-surface px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => handleExportSingleInvoice(inspectedRecord)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#141820] hover:border-primary hover:text-primary"
              >
                <MdOutlineFileDownload className="size-4" />
                <span>Download CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setInspectedRecord(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                Done
              </button>
            </div>
          </aside>
        </div>
      )}
    </AdminShell>
  );
}
