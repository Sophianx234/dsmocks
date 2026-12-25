"use client";

import { useEffect, useState } from "react";
import {
  MdAdd,
  MdClose,
  MdDeleteOutline,
  MdEdit,
  MdLocalShipping,
  MdPhone,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import type {
  CourierContactRule,
  DeliveryRegionRule,
} from "@/lib/server-delivery-store";

const GHANA_REGIONS = [
  "Greater Accra",
  "Ashanti",
  "Northern",
  "Western",
  "Central",
  "Eastern",
  "Volta",
  "Upper East",
  "Upper West",
  "Bono",
  "Bono East",
  "Ahafo",
  "Savannah",
  "North East",
  "Oti",
  "Western North",
] as const;

export function AdminDeliveryView() {
  const [regions, setRegions] = useState<DeliveryRegionRule[]>([]);
  const [couriers, setCouriers] = useState<CourierContactRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Region Drawer State
  const [isRegionDrawerOpen, setIsRegionDrawerOpen] = useState(false);
  const [editingRegionId, setEditingRegionId] = useState<string | null>(null);
  const [regionName, setRegionName] = useState<string>(GHANA_REGIONS[0]);
  const [regionFee, setRegionFee] = useState<string>("");
  const [regionEta, setRegionEta] = useState<string>("1–3 business days");
  const [regionActive, setRegionActive] = useState<boolean>(true);
  const [regionError, setRegionError] = useState<string | null>(null);

  // Courier Drawer State
  const [isCourierDrawerOpen, setIsCourierDrawerOpen] = useState(false);
  const [editingCourierId, setEditingCourierId] = useState<string | null>(null);
  const [courierName, setCourierName] = useState("");
  const [courierPhone, setCourierPhone] = useState("");
  const [courierArea, setCourierArea] = useState("");
  const [courierNotes, setCourierNotes] = useState("");
  const [courierError, setCourierError] = useState<string | null>(null);

  // Confirmation Modal State
  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "region"; item: DeliveryRegionRule }
    | { kind: "courier"; item: CourierContactRule }
    | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/delivery", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            regions?: DeliveryRegionRule[];
            couriers?: CourierContactRule[];
          } | null,
        ) => {
          if (cancelled) return;
          if (Array.isArray(payload?.regions)) setRegions(payload.regions);
          if (Array.isArray(payload?.couriers)) setCouriers(payload.couriers);
          setLoading(false);
        },
      )
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 2600);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const persistAll = async (
    nextRegions: DeliveryRegionRule[],
    nextCouriers: CourierContactRule[],
    successMsg: string,
  ) => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/delivery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regions: nextRegions, couriers: nextCouriers }),
      });
      if (!res.ok) throw new Error("Failed to save");
      const saved = (await res.json()) as {
        regions?: DeliveryRegionRule[];
        couriers?: CourierContactRule[];
      };
      if (Array.isArray(saved.regions)) setRegions(saved.regions);
      if (Array.isArray(saved.couriers)) setCouriers(saved.couriers);
      setFeedback(successMsg);
    } catch {
      setFeedback("Could not save changes — please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // Region actions
  const openAddRegion = () => {
    const taken = new Set(regions.map((r) => r.region));
    const firstAvailable =
      GHANA_REGIONS.find((r) => !taken.has(r)) ?? GHANA_REGIONS[0];
    setEditingRegionId(null);
    setRegionName(firstAvailable);
    setRegionFee("");
    setRegionEta("1–3 business days");
    setRegionActive(true);
    setRegionError(null);
    setIsRegionDrawerOpen(true);
  };

  const openEditRegion = (entry: DeliveryRegionRule) => {
    setEditingRegionId(entry.id);
    setRegionName(entry.region);
    setRegionFee(String(entry.fee));
    setRegionEta(entry.estimatedTime);
    setRegionActive(entry.active);
    setRegionError(null);
    setIsRegionDrawerOpen(true);
  };

  const handleSaveRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericFee = Number(regionFee);
    if (!regionName.trim()) {
      setRegionError("Select a region.");
      return;
    }
    if (Number.isNaN(numericFee) || numericFee < 0) {
      setRegionError("Enter a valid delivery fee.");
      return;
    }

    const nextRegions = editingRegionId
      ? regions.map((r) =>
          r.id === editingRegionId
            ? {
                ...r,
                region: regionName.trim(),
                fee: Number(numericFee.toFixed(2)),
                estimatedTime: regionEta.trim() || "1–3 business days",
                active: regionActive,
              }
            : r,
        )
      : [
          ...regions,
          {
            id: `reg-${Date.now()}`,
            region: regionName.trim(),
            fee: Number(numericFee.toFixed(2)),
            estimatedTime: regionEta.trim() || "1–3 business days",
            active: regionActive,
          },
        ];

    setIsRegionDrawerOpen(false);
    await persistAll(
      nextRegions,
      couriers,
      editingRegionId
        ? `Updated ${regionName} delivery fee`
        : `Added ${regionName} delivery region`,
    );
  };

  const handleToggleRegionActive = async (id: string) => {
    const nextRegions = regions.map((r) =>
      r.id === id ? { ...r, active: !r.active } : r,
    );
    await persistAll(nextRegions, couriers, "Updated region status");
  };

  // Courier actions
  const openAddCourier = () => {
    setEditingCourierId(null);
    setCourierName("");
    setCourierPhone("");
    setCourierArea("");
    setCourierNotes("");
    setCourierError(null);
    setIsCourierDrawerOpen(true);
  };

  const openEditCourier = (entry: CourierContactRule) => {
    setEditingCourierId(entry.id);
    setCourierName(entry.name);
    setCourierPhone(entry.phoneWhatsapp);
    setCourierArea(entry.coverageArea);
    setCourierNotes(entry.notes);
    setCourierError(null);
    setIsCourierDrawerOpen(true);
  };

  const handleSaveCourier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courierName.trim()) {
      setCourierError("Courier or rider name is required.");
      return;
    }

    const nextCouriers = editingCourierId
      ? couriers.map((c) =>
          c.id === editingCourierId
            ? {
                ...c,
                name: courierName.trim(),
                phoneWhatsapp: courierPhone.trim(),
                coverageArea: courierArea.trim(),
                notes: courierNotes.trim(),
              }
            : c,
        )
      : [
          ...couriers,
          {
            id: `cour-${Date.now()}`,
            name: courierName.trim(),
            phoneWhatsapp: courierPhone.trim(),
            coverageArea: courierArea.trim(),
            notes: courierNotes.trim(),
          },
        ];

    setIsCourierDrawerOpen(false);
    await persistAll(
      regions,
      nextCouriers,
      editingCourierId ? "Updated courier contact" : "Added courier contact",
    );
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === "region") {
      const nextRegions = regions.filter(
        (r) => r.id !== pendingDelete.item.id,
      );
      setPendingDelete(null);
      await persistAll(
        nextRegions,
        couriers,
        `Removed ${pendingDelete.item.region}`,
      );
    } else {
      const nextCouriers = couriers.filter(
        (c) => c.id !== pendingDelete.item.id,
      );
      setPendingDelete(null);
      await persistAll(
        regions,
        nextCouriers,
        `Removed ${pendingDelete.item.name}`,
      );
    }
  };

  return (
    <AdminShell activeSection="Delivery">
      <div className="flex flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#141820]">
              Delivery
            </h1>
            <p className="mt-0.5 text-[13px] text-[#5c6574]">
              Set delivery fees by Ghana region. Changes apply automatically at
              checkout.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {feedback && (
              <span className="rounded-[3px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-1.5 font-mono text-[11.5px] font-semibold text-[#15803d]">
                {feedback}
              </span>
            )}
            <button
              type="button"
              onClick={openAddRegion}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[3px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
            >
              <MdAdd className="size-4.5" />
              <span>Add Region</span>
            </button>
          </div>
        </div>

        {/* Section 1: Regions & Delivery Fees Table */}
        <section
          aria-label="Regions and delivery fees"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          <div className="border-b border-[#eff2f6] px-5 py-4 sm:px-6">
            <h2 className="text-[15.5px] font-semibold text-[#141820]">
              Regions &amp; Delivery Fees
            </h2>
          </div>

          {loading ? (
            <div className="px-6 py-12 text-center font-mono text-[12.5px] text-muted-foreground">
              Loading delivery regions...
            </div>
          ) : regions.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <MdLocalShipping className="mx-auto size-8 text-[#9aa3b2]" />
              <p className="mt-2.5 text-[14px] font-semibold text-[#141820]">
                No delivery regions configured yet
              </p>
              <p className="mt-1 text-[12.5px] text-muted-foreground">
                Add Ghana regions and their delivery fees to display them at
                checkout.
              </p>
              <button
                type="button"
                onClick={openAddRegion}
                className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
              >
                <MdAdd className="size-4" />
                <span>Add Region</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eff2f6] text-[12px] font-medium text-[#6d7685]">
                    <th className="px-6 py-3.5 font-medium">Region</th>
                    <th className="px-4 py-3.5 font-medium">Delivery Fee</th>
                    <th className="px-4 py-3.5 font-medium">Est. Time</th>
                    <th className="px-4 py-3.5 font-medium">Active</th>
                    <th className="px-6 py-3.5 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2f6] text-[13px]">
                  {regions.map((entry) => (
                    <tr key={entry.id} className="hover:bg-background/50">
                      <td className="px-6 py-3.5 font-semibold text-[#141820]">
                        {entry.region}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#141820] tabular-nums">
                        GHS {entry.fee.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-[#5c6574]">
                        {entry.estimatedTime}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={entry.active}
                          aria-label={`Toggle ${entry.region} active`}
                          disabled={isSaving}
                          onClick={() => void handleToggleRegionActive(entry.id)}
                          className={`relative inline-flex h-5.5 w-10 cursor-pointer items-center rounded-full transition-colors ${
                            entry.active ? "bg-primary" : "bg-[#cbd5e1]"
                          }`}
                        >
                          <span
                            className={`inline-block size-4 rounded-full bg-white shadow-xs transition-transform ${
                              entry.active ? "translate-x-5" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditRegion(entry)}
                            aria-label={`Edit ${entry.region}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e3e7ef] text-[#4a5260] hover:border-primary hover:text-primary"
                          >
                            <MdEdit className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({ kind: "region", item: entry })
                            }
                            aria-label={`Delete ${entry.region}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e3e7ef] text-[#7c8594] hover:border-[#f3c4c4] hover:bg-[#fff5f5] hover:text-[#c83232]"
                          >
                            <MdDeleteOutline className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Section 2: Courier & Dispatch Contacts */}
        <section
          aria-label="Courier and dispatch contacts"
          className="rounded-[4px] border border-[#e6eaf0] bg-surface"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eff2f6] px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-[15.5px] font-semibold text-[#141820]">
                Courier &amp; Dispatch Contacts
              </h2>
              <p className="mt-0.5 text-[12px] text-[#6d7685]">
                Keep preferred riders and courier numbers handy for dispatch.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddCourier}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[12.5px] font-semibold text-[#141820] hover:border-primary hover:text-primary"
            >
              <MdAdd className="size-4" />
              <span>Add Courier</span>
            </button>
          </div>

          {couriers.length === 0 ? (
            <div className="px-6 py-10 text-center text-[13px] text-muted-foreground">
              No courier or dispatch contacts added yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#eff2f6]">
              {couriers.map((courier) => (
                <li
                  key={courier.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#141820]">
                      {courier.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[12.5px] text-[#5c6574]">
                      {courier.phoneWhatsapp && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <MdPhone className="size-3.5 text-primary" />
                          {courier.phoneWhatsapp}
                        </span>
                      )}
                      {courier.coverageArea && (
                        <span>{courier.coverageArea}</span>
                      )}
                    </div>
                    {courier.notes && (
                      <p className="mt-1 text-[12px] text-[#6d7685]">
                        {courier.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditCourier(courier)}
                      aria-label={`Edit ${courier.name}`}
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e3e7ef] text-[#4a5260] hover:border-primary hover:text-primary"
                    >
                      <MdEdit className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ kind: "courier", item: courier })
                      }
                      aria-label={`Delete ${courier.name}`}
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] border border-[#e3e7ef] text-[#7c8594] hover:border-[#f3c4c4] hover:bg-[#fff5f5] hover:text-[#c83232]"
                    >
                      <MdDeleteOutline className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Right-Side Slide-Over Drawer: Add / Edit Region */}
      {isRegionDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingRegionId ? "Edit delivery region" : "Add delivery region"}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            onClick={() => setIsRegionDrawerOpen(false)}
            className="fixed inset-0 bg-[#141820]/35 backdrop-blur-[2px]"
          />
          <form
            onSubmit={(e) => void handleSaveRegion(e)}
            className="relative z-10 flex h-full w-full max-w-[400px] flex-col justify-between bg-surface p-6 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#eff2f6] pb-4">
                <h2 className="font-serif text-[24px] text-[#141820]">
                  {editingRegionId ? "Edit Region" : "Add Region"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsRegionDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] hover:bg-background hover:text-[#141820]"
                >
                  <MdClose className="size-5" />
                </button>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="delivery-region-select"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Ghana Region
                  </label>
                  <select
                    id="delivery-region-select"
                    value={regionName}
                    onChange={(e) => setRegionName(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  >
                    {GHANA_REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="delivery-region-fee"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Delivery Fee (GHS)
                  </label>
                  <input
                    id="delivery-region-fee"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={regionFee}
                    onChange={(e) => setRegionFee(e.target.value)}
                    placeholder="e.g. 40.00"
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="delivery-region-eta"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Estimated Delivery Time
                  </label>
                  <input
                    id="delivery-region-eta"
                    type="text"
                    value={regionEta}
                    onChange={(e) => setRegionEta(e.target.value)}
                    placeholder="e.g. 1–2 business days"
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-[#141820]">
                  <input
                    type="checkbox"
                    checked={regionActive}
                    onChange={(e) => setRegionActive(e.target.checked)}
                    className="size-4 accent-primary"
                  />
                  <span>Active at checkout</span>
                </label>

                {regionError && (
                  <p className="text-[12px] font-medium text-[#c83232]">
                    {regionError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                onClick={() => setIsRegionDrawerOpen(false)}
                className="h-9.5 cursor-pointer rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-9.5 cursor-pointer rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3] disabled:opacity-60"
              >
                {editingRegionId ? "Save Changes" : "Add Region"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Right-Side Slide-Over Drawer: Add / Edit Courier */}
      {isCourierDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingCourierId ? "Edit courier" : "Add courier"}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            onClick={() => setIsCourierDrawerOpen(false)}
            className="fixed inset-0 bg-[#141820]/35 backdrop-blur-[2px]"
          />
          <form
            onSubmit={(e) => void handleSaveCourier(e)}
            className="relative z-10 flex h-full w-full max-w-[400px] flex-col justify-between bg-surface p-6 shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between border-b border-[#eff2f6] pb-4">
                <h2 className="font-serif text-[24px] text-[#141820]">
                  {editingCourierId ? "Edit Courier" : "Add Courier"}
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCourierDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] hover:bg-background hover:text-[#141820]"
                >
                  <MdClose className="size-5" />
                </button>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="courier-name"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Name
                  </label>
                  <input
                    id="courier-name"
                    type="text"
                    required
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. Kwame Mensah Dispatch"
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="courier-phone"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="courier-phone"
                    type="tel"
                    value={courierPhone}
                    onChange={(e) => setCourierPhone(e.target.value)}
                    placeholder="020 000 0000"
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="courier-area"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Coverage Area
                  </label>
                  <input
                    id="courier-area"
                    type="text"
                    value={courierArea}
                    onChange={(e) => setCourierArea(e.target.value)}
                    placeholder="e.g. Greater Accra, Ashanti"
                    className="mt-1.5 h-10 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="courier-notes"
                    className="block text-[12px] font-semibold text-[#141820]"
                  >
                    Notes (optional)
                  </label>
                  <textarea
                    id="courier-notes"
                    rows={3}
                    value={courierNotes}
                    onChange={(e) => setCourierNotes(e.target.value)}
                    placeholder="Preferred dispatch hours or pickup instructions..."
                    className="mt-1.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface p-3 text-[13px] text-[#141820] focus:border-primary focus:outline-none"
                  />
                </div>

                {courierError && (
                  <p className="text-[12px] font-medium text-[#c83232]">
                    {courierError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                onClick={() => setIsCourierDrawerOpen(false)}
                className="h-9.5 cursor-pointer rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="h-9.5 cursor-pointer rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-[#054aa3] disabled:opacity-60"
              >
                {editingCourierId ? "Save Changes" : "Add Courier"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Confirmation Modal (Delete Region / Courier) */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
        >
          <div
            onClick={() => setPendingDelete(null)}
            className="fixed inset-0 bg-[#141820]/45 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-[420px] rounded-[4px] border border-[#e3e7ef] bg-surface p-6 shadow-2xl">
            <h2 className="font-serif text-[23px] text-[#141820]">
              {pendingDelete.kind === "region"
                ? "Delete delivery region?"
                : "Delete courier contact?"}
            </h2>
            <p className="mt-2 text-[13.5px] text-[#5c6574]">
              Remove{" "}
              <strong className="text-[#141820]">
                {pendingDelete.kind === "region"
                  ? pendingDelete.item.region
                  : pendingDelete.item.name}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#eff2f6] pt-4">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="h-9 cursor-pointer rounded-[3px] border border-[#dfe4ed] bg-surface px-4 text-[12.5px] font-semibold text-[#3d4750]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleConfirmDelete()}
                className="h-9 cursor-pointer rounded-[3px] bg-[#c83232] px-4 text-[12.5px] font-semibold text-white hover:bg-[#a92626] disabled:opacity-60"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
