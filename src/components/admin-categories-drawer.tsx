"use client";

import { useEffect, useState } from "react";
import {
  MdAdd,
  MdCheck,
  MdClose,
  MdDeleteOutline,
  MdEdit,
  MdOutlineCategory,
} from "react-icons/md";

interface AdminCategoriesDrawerProps {
  open: boolean;
  onClose: () => void;
  onCategoriesChanged?: (categories: string[]) => void;
}

export function AdminCategoriesDrawer({
  open,
  onClose,
  onCategoriesChanged,
}: AdminCategoriesDrawerProps) {
  const [categories, setCategories] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [confirmDeleteName, setConfirmDeleteName] = useState<string | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void fetch("/api/categories", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed"))))
      .then(
        (payload: {
          categories?: string[];
          counts?: Record<string, number>;
        }) => {
          if (cancelled) return;
          const list = Array.isArray(payload.categories)
            ? payload.categories
            : [];
          setCategories(list);
          setCounts(payload.counts ?? {});
          setIsLoading(false);
          setErrorMessage(null);
          onCategoriesChanged?.(list);
        },
      )
      .catch(() => {
        if (cancelled) return;
        setIsLoading(false);
        setErrorMessage("Could not load categories right now.");
      });

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const flashSuccess = (msg: string) => {
    setSuccessMessage(msg);
    window.setTimeout(() => setSuccessMessage(null), 2600);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setErrorMessage("Enter a category name.");
      return;
    }

    setErrorMessage(null);
    setIsAdding(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        categories?: string[];
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload.error || "Could not add category.");
        return;
      }
      const next = payload.categories ?? [];
      setCategories(next);
      setNewName("");
      onCategoriesChanged?.(next);
      flashSuccess(`Added "${trimmed}"`);
    } catch {
      setErrorMessage("Could not add category right now.");
    } finally {
      setIsAdding(false);
    }
  };

  const handleRenameSubmit = async (oldName: string) => {
    const trimmed = editDraft.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingName(null);
      return;
    }

    setErrorMessage(null);
    setIsSavingEdit(true);
    try {
      const res = await fetch("/api/categories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldName, newName: trimmed }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        categories?: string[];
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload.error || "Could not rename category.");
        return;
      }
      const next = payload.categories ?? [];
      setCategories(next);
      setCounts((prev) => {
        const updated = { ...prev };
        const moved = updated[oldName] ?? 0;
        delete updated[oldName];
        if (moved > 0) updated[trimmed] = moved;
        return updated;
      });
      setEditingName(null);
      onCategoriesChanged?.(next);
      flashSuccess(`Renamed to "${trimmed}"`);
    } catch {
      setErrorMessage("Could not rename category right now.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (name: string) => {
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      const res = await fetch(
        `/api/categories?name=${encodeURIComponent(name)}`,
        { method: "DELETE" },
      );
      const payload = (await res.json()) as {
        ok?: boolean;
        categories?: string[];
        error?: string;
      };
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload.error || "Could not delete category.");
        setConfirmDeleteName(null);
        return;
      }
      const next = payload.categories ?? [];
      setCategories(next);
      setConfirmDeleteName(null);
      onCategoriesChanged?.(next);
      flashSuccess(`Removed "${name}"`);
    } catch {
      setErrorMessage("Could not delete category right now.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Manage product categories"
    >
      <div
        className="fixed inset-0 bg-[#141820]/30 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#e3e7ef] bg-surface shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#e6eaf0] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center rounded-[3px] bg-primary/10 text-primary">
              <MdOutlineCategory className="size-4.5" />
            </span>
            <div>
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-[#141820]">
                Manage Categories
              </h2>
              <p className="text-[12px] text-muted-foreground">
                Add, rename, or remove unused product categories
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close categories drawer"
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-muted-foreground transition-colors hover:bg-background hover:text-[#141820]"
          >
            <MdClose className="size-5" />
          </button>
        </div>

        {/* Add Category Form */}
        <form
          onSubmit={handleAdd}
          className="border-b border-[#eceff4] bg-[#f9fafc] px-6 py-4"
        >
          <label
            htmlFor="new-category-input"
            className="block text-[11px] font-semibold tracking-[0.06em] text-[#5c6574] uppercase"
          >
            New Category
          </label>
          <div className="mt-2 flex items-center gap-2">
            <input
              id="new-category-input"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Wedding Sets"
              className="h-9.5 flex-1 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[13px] text-[#141820] placeholder:text-[#8c95a4] focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAdding || !newName.trim()}
              className="inline-flex h-9.5 shrink-0 cursor-pointer items-center gap-1 rounded-[3px] bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3] disabled:opacity-55"
            >
              <MdAdd className="size-4" />
              <span>{isAdding ? "Adding..." : "Add"}</span>
            </button>
          </div>
        </form>

        {/* Feedback Banners */}
        {errorMessage && (
          <div className="mx-6 mt-4 rounded-[3px] border border-[#f8caca] bg-[#fff5f5] px-3 py-2 text-[12px] font-medium text-[#b91c1c]">
            {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="mx-6 mt-4 flex items-center gap-1.5 rounded-[3px] border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-[12px] font-medium text-[#15803d]">
            <MdCheck className="size-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Categories List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading ? (
            <p className="py-10 text-center font-mono text-[12px] text-muted-foreground">
              Loading categories...
            </p>
          ) : categories.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-muted-foreground">
              No categories configured yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#eceff4] rounded-[4px] border border-[#e6eaf0]">
              {categories.map((cat) => {
                const productCount = counts[cat] ?? 0;
                const isEditing = editingName === cat;
                const isConfirmingDelete = confirmDeleteName === cat;

                return (
                  <li key={cat} className="px-4 py-3">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleRenameSubmit(cat);
                            }
                            if (e.key === "Escape") {
                              setEditingName(null);
                            }
                          }}
                          autoFocus
                          className="h-8.5 flex-1 rounded-[3px] border border-primary bg-surface px-2.5 text-[13px] text-[#141820] focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isSavingEdit}
                          onClick={() => void handleRenameSubmit(cat)}
                          className="inline-flex h-8.5 cursor-pointer items-center rounded-[3px] bg-primary px-3 text-[12px] font-semibold text-white hover:bg-[#054aa3] disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingName(null)}
                          className="inline-flex h-8.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] px-2.5 text-[12px] text-[#4a5260] hover:bg-background"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : isConfirmingDelete ? (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[12.5px] text-[#b91c1c]">
                          Delete <strong>{cat}</strong>?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(cat)}
                            className="inline-flex h-7.5 cursor-pointer items-center rounded-[3px] bg-[#c83232] px-3 text-[11.5px] font-semibold text-white hover:bg-[#a92626] disabled:opacity-60"
                          >
                            {isDeleting ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteName(null)}
                            className="inline-flex h-7.5 cursor-pointer items-center rounded-[3px] border border-[#dfe4ed] px-2.5 text-[11.5px] text-[#4a5260] hover:bg-background"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-medium text-[#141820]">
                            {cat}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                            {productCount}{" "}
                            {productCount === 1 ? "product" : "products"}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingName(cat);
                              setEditDraft(cat);
                              setConfirmDeleteName(null);
                              setErrorMessage(null);
                            }}
                            aria-label={`Rename ${cat}`}
                            title="Rename category"
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] transition-colors hover:bg-background hover:text-primary"
                          >
                            <MdEdit className="size-4" />
                          </button>
                          <button
                            type="button"
                            disabled={productCount > 0}
                            onClick={() => {
                              setConfirmDeleteName(cat);
                              setEditingName(null);
                              setErrorMessage(null);
                            }}
                            aria-label={`Delete ${cat}`}
                            title={
                              productCount > 0
                                ? `Reassign ${productCount} product(s) before deleting`
                                : "Delete category"
                            }
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[3px] text-[#5c6574] transition-colors hover:bg-[#fee2e2] hover:text-[#c83232] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <MdDeleteOutline className="size-4" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="border-t border-[#e6eaf0] bg-[#f9fafc] px-6 py-3.5 text-[11.5px] text-muted-foreground">
          Categories with assigned products cannot be deleted until reassigned.
          Renaming updates linked products automatically.
        </div>
      </aside>
    </div>
  );
}
