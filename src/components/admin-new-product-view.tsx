"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  MdArrowForward,
  MdCheck,
  MdCheckCircle,
  MdKeyboardArrowDown,
  MdOutlineFileUpload,
  MdUnfoldMore,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import DescriptionRichEditor from "@/components/description-rich-editor";
import {
  INITIAL_ADMIN_PRODUCTS,
  loadCustomAdminProducts,
  prependCustomAdminProduct,
  type AdminProductRow,
  type AdminProductStatus,
} from "@/data/admin-products";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/data/products";

type ProductVisibilityMode = "Published" | "Schedule" | "Hidden";
type ProductGender = "Men" | "Women" | "Unisex" | "Children";

const BRAND_ATELIER_OPTIONS = [
  "D smocks Heritage Atelier",
  "Tamale Master Weavers",
  "Bolgatanga Loom Collective",
  "Northern Royal Fugu",
  "D smocks Contemporary",
] as const;

const PARENT_CATEGORY_OPTIONS = [
  "Northern Handloom Apparel",
  "Heritage Ceremonial Wear",
  "Woven Carryalls & Bags",
  "Artisan Headwear & Footwear",
  "Family & Gift Editions",
] as const;

const STUDIO_GALLERY_PRESETS = [
  { label: "Midnight Batakari", src: "/imgs/products/p-3.jpg" },
  { label: "Ecru Embroidered Smock", src: "/imgs/products/p-2.jpg" },
  { label: "Cobalt Fugu Blouse", src: "/imgs/products/p-7.jpg" },
  { label: "Ochre Loom Jacket", src: "/imgs/products/p-6.jpg" },
  { label: "Handloom Strip Tote", src: "/imgs/products/p-5.jpg" },
  { label: "Structured Indigo Kufi", src: "/imgs/products/p-11.jpg" },
  { label: "Folded Indigo Gift Set", src: "/imgs/products/p-12.jpg" },
  { label: "Stripe Textured Tee", src: "/imgs/products/p-14.jpg" },
] as const;

const INITIAL_DESCRIPTION_HTML =
  "<p>Hand-loomed on narrow traditional strip looms in Northern Ghana from heavyweight breathable cotton. Joined seam by seam and finished with geometric chest and neckline embroidery designed to soften gracefully with every wear.</p>";

export function AdminNewProductView() {
  // Left Card 1: Basic Information
  const [brandName, setBrandName] = useState<string>(BRAND_ATELIER_OPTIONS[0]);
  const [category, setCategory] = useState<ProductCategory>("Men's Smocks");
  const [gender, setGender] = useState<ProductGender>("Men");
  const [priceInput, setPriceInput] = useState<string>("124.00");
  const [productName, setProductName] = useState<string>(
    "Royal Cobalt Ceremonial Batakari",
  );
  const [descriptionHtml, setDescriptionHtml] = useState<string>(
    INITIAL_DESCRIPTION_HTML,
  );
  const [descriptionPlain, setDescriptionPlain] = useState<string>(
    "Hand-loomed on narrow traditional strip looms in Northern Ghana from heavyweight breathable cotton.",
  );
  const [editorResetSeed, setEditorResetSeed] = useState<number>(0);

  // Left Card 2: Meta Information (Page title & Meta description)
  const [pageTitle, setPageTitle] = useState<string>(
    "Get complimentary delivery in Accra, or pick up available pieces at our Cantonments Atelier",
  );
  const [metaDescription, setMetaDescription] = useState<string>(
    "Shop authentic strip-woven Ghanaian batakari and contemporary fugu silhouettes crafted by master weavers in Tamale and Bolgatanga. Fast nationwide & international dispatch.",
  );

  // Right Card 1: Visibility
  const [visibility, setVisibility] =
    useState<ProductVisibilityMode>("Schedule");
  const [publishDateText, setPublishDateText] =
    useState<string>("Sunday 27.12.2026");

  // Right Card 2: Parent Category
  const [parentCategory, setParentCategory] = useState<string>(
    PARENT_CATEGORY_OPTIONS[0],
  );

  // Right Card 3: Product Image (Hero + 2 Secondary Thumbnails)
  const [galleryImages, setGalleryImages] = useState<[string, string, string]>([
    "/imgs/products/p-3.jpg",
    "/imgs/products/p-2.jpg",
    "/imgs/products/p-7.jpg",
  ]);
  const [activeSlotIndex, setActiveSlotIndex] = useState<0 | 1 | 2>(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Feedback & validation
  const [formError, setFormError] = useState<string | null>(null);
  const [savedProduct, setSavedProduct] = useState<AdminProductRow | null>(
    null,
  );
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const parsedPrice = Number.parseFloat(priceInput.replace(/[^0-9.]/g, ""));
  const isPriceValid = !Number.isNaN(parsedPrice) && parsedPrice > 0;
  const isDescriptionValid = descriptionPlain.trim().length >= 10;

  const applyUploadedFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const urls: string[] = [];
    for (let i = 0; i < Math.min(files.length, 3); i++) {
      const file = files[i];
      if (file.type.startsWith("image/")) {
        urls.push(URL.createObjectURL(file));
      }
    }
    if (urls.length === 0) return;

    setGalleryImages((prev) => {
      const next: [string, string, string] = [...prev];
      if (urls.length === 1) {
        next[activeSlotIndex] = urls[0];
      } else {
        urls.forEach((u, idx) => {
          if (idx < 3) next[idx] = u;
        });
      }
      return next;
    });
  };

  const handleDuplicateDraft = () => {
    const trimmed = productName.trim() || "Untitled Handloom Piece";
    const nextName = trimmed.endsWith("(Copy)") ? trimmed : `${trimmed} (Copy)`;
    setProductName(nextName);
    setSavedProduct(null);
    setFormError(null);
    setEditorResetSeed((prev) => prev + 1);
    setDuplicateNotice("Duplicated current draft for rapid variant entry");
    window.setTimeout(() => setDuplicateNotice(null), 2600);
  };

  const handleSaveProduct = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = productName.trim();

    if (!cleanName) {
      setFormError("Please enter a Product Name before saving.");
      return;
    }
    if (!isPriceValid) {
      setFormError("Please enter a valid Price greater than £0.00.");
      return;
    }

    setFormError(null);

    const existingCustom = loadCustomAdminProducts();
    const serial = INITIAL_ADMIN_PRODUCTS.length + existingCustom.length + 1;
    const padded = String(serial).padStart(3, "0");

    const mappedStatus: AdminProductStatus =
      visibility === "Hidden" ? "Non Active" : "Active";

    const newRecord: AdminProductRow = {
      uid: `adm-prod-custom-${serial}-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      productId: `PDT-10022026-${padded}`,
      storefrontId: "p-3",
      name: cleanName,
      category,
      price: Number(parsedPrice.toFixed(2)),
      stock: visibility === "Hidden" ? 0 : 28,
      sizes: gender === "Children" ? ["S", "M"] : ["S", "M", "L", "XL"],
      status: mappedStatus,
      image: galleryImages[activeSlotIndex],
      updatedAt: "Dec 20, 2026",
    };

    prependCustomAdminProduct(newRecord);
    setSavedProduct(newRecord);
  };

  return (
    <AdminShell activeSection="Products">
      <form onSubmit={handleSaveProduct} className="flex flex-col gap-5">
        {/* TOP PAGE BAR: Title + Breadcrumb (Left) | Duplicate + Save (Right) */}
        <div className="flex flex-col justify-between gap-4 rounded-[4px] border border-[#e6eaf0] bg-surface px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[23px]">
              Add New Product
            </h2>
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#8b94a3]"
            >
              <span>/</span>
              <Link
                href="/admin/products"
                className="transition-colors hover:text-primary"
              >
                Products
              </Link>
              <span>/</span>
              <span className="text-[#6e7785]">New Product</span>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {duplicateNotice && (
              <span className="rounded-[3px] bg-primary/[0.08] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-primary">
                {duplicateNotice}
              </span>
            )}

            <button
              type="button"
              onClick={handleDuplicateDraft}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-[#eef1f6] px-4.5 text-[13px] font-semibold text-[#4a5260] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#e3e7ef] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#141820]"
            >
              Duplicate
            </button>

            <button
              type="submit"
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5.5 text-[13px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              Save
            </button>
          </div>
        </div>

        {/* VALIDATION OR SAVED FEEDBACK BANNER */}
        {formError && (
          <div className="rounded-[4px] border border-[#f8caca] bg-[#fff5f5] px-4 py-3 text-[13px] font-medium text-[#b91c1c]">
            {formError}
          </div>
        )}

        {savedProduct && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3 text-[13px]">
            <div className="flex items-center gap-2 text-[#15803d]">
              <MdCheck className="size-4.5 shrink-0" />
              <span>
                Saved{" "}
                <strong className="font-semibold">{savedProduct.name}</strong> (
                <span className="font-mono">{savedProduct.productId}</span>) to
                the D smocks catalog.
              </span>
            </div>

            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
            >
              <span>View in List Product</span>
              <MdArrowForward className="size-4" />
            </Link>
          </div>
        )}

        {/* MAIN 2-COLUMN EDITORIAL GRID */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_340px]">
          {/* LEFT COLUMN: Basic Information + Meta Information */}
          <div className="flex flex-col gap-5">
            {/* LEFT CARD 1: Basic Information */}
            <section
              aria-label="Basic Information"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5 sm:p-6"
            >
              <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#141820]">
                Basic Information
              </h3>

              <div className="mt-4 flex flex-col gap-4">
                {/* Brand Name */}
                <div>
                  <label
                    htmlFor="np-brand"
                    className="block text-[12.5px] font-semibold text-[#2b313b]"
                  >
                    Brand Name
                  </label>
                  <div className="relative mt-1.5">
                    <select
                      id="np-brand"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      className="h-10.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#e2e6ee] bg-surface pr-9 pl-3.5 text-[13px] font-medium text-[#141820] transition-colors focus:border-primary focus:outline-none"
                    >
                      {BRAND_ATELIER_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                    <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-[#6e7785]" />
                  </div>
                </div>

                {/* 3-Column Row: Category ✓ | Gender | Price ✓ */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[1.45fr_0.95fr_0.85fr]">
                  {/* Category */}
                  <div>
                    <label
                      htmlFor="np-category"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2b313b]"
                    >
                      <span>Category</span>
                      <MdCheckCircle className="size-3.5 text-[#7a8394]" />
                    </label>
                    <div className="relative mt-1.5">
                      <select
                        id="np-category"
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as ProductCategory)
                        }
                        className="h-10.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#e2e6ee] bg-surface pr-9 pl-3.5 text-[13px] font-medium text-[#141820] transition-colors focus:border-primary focus:outline-none"
                      >
                        {PRODUCT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-[#6e7785]" />
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label
                      htmlFor="np-gender"
                      className="block text-[12.5px] font-semibold text-[#2b313b]"
                    >
                      Gender
                    </label>
                    <div className="relative mt-1.5">
                      <select
                        id="np-gender"
                        value={gender}
                        onChange={(e) =>
                          setGender(e.target.value as ProductGender)
                        }
                        className="h-10.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#e2e6ee] bg-surface pr-9 pl-3.5 text-[13px] font-medium text-[#141820] transition-colors focus:border-primary focus:outline-none"
                      >
                        <option value="Men">Male</option>
                        <option value="Women">Female</option>
                        <option value="Unisex">Unisex</option>
                        <option value="Children">Children</option>
                      </select>
                      <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-3 size-4.5 -translate-y-1/2 text-[#6e7785]" />
                    </div>
                  </div>

                  {/* Price */}
                  <div>
                    <label
                      htmlFor="np-price"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2b313b]"
                    >
                      <span>Price</span>
                      <MdCheckCircle
                        className={`size-3.5 ${
                          isPriceValid ? "text-[#7a8394]" : "text-[#cbd2de]"
                        }`}
                      />
                    </label>
                    <div className="mt-1.5 flex h-10.5 items-center rounded-[3px] border border-[#e2e6ee] bg-surface px-3 transition-colors focus-within:border-primary">
                      <span className="mr-1 font-mono text-[13px] font-medium text-[#5c6574]">
                        £
                      </span>
                      <input
                        id="np-price"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={priceInput}
                        onChange={(e) => setPriceInput(e.target.value)}
                        className="w-full bg-transparent font-mono text-[13px] font-semibold text-[#141820] tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Product Name */}
                <div>
                  <label
                    htmlFor="np-name"
                    className="block text-[12.5px] font-semibold text-[#2b313b]"
                  >
                    Product Name
                  </label>
                  <input
                    id="np-name"
                    type="text"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="e.g. Royal Cobalt Ceremonial Batakari"
                    className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#e2e6ee] bg-surface px-3.5 text-[13px] font-medium text-[#141820] placeholder:text-[#8b94a3] transition-colors focus:border-primary focus:outline-none"
                  />
                </div>

                {/* Description + TipTap WYSIWYG Rich-Text Editor */}
                <div>
                  <span className="mb-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2b313b]">
                    <span>Description</span>
                    <MdCheckCircle
                      className={`size-3.5 ${
                        isDescriptionValid ? "text-[#7a8394]" : "text-[#cbd2de]"
                      }`}
                    />
                  </span>

                  <DescriptionRichEditor
                    value={descriptionHtml}
                    resetSeed={editorResetSeed}
                    onChange={(html, plain) => {
                      setDescriptionHtml(html);
                      setDescriptionPlain(plain);
                    }}
                  />
                </div>
              </div>
            </section>

            {/* LEFT CARD 2: Meta & Search Listing Information */}
            <section
              aria-label="Search and Meta Information"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5 sm:p-6"
            >
              <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#141820]">
                Meta Information
              </h3>
              <p className="mt-1.5 max-w-[60ch] text-[12.5px] leading-relaxed text-[#7a8394]">
                Configure how this handwoven piece appears across search engine
                listings, social cards, and storefront category previews.
              </p>

              <div className="mt-4 flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="np-page-title"
                    className="block text-[12.5px] font-semibold text-[#2b313b]"
                  >
                    Page title
                  </label>
                  <input
                    id="np-page-title"
                    type="text"
                    value={pageTitle}
                    onChange={(e) => setPageTitle(e.target.value)}
                    className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#e2e6ee] bg-surface px-3.5 text-[13px] text-[#343b46] transition-colors focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="np-meta-desc"
                    className="block text-[12.5px] font-semibold text-[#2b313b]"
                  >
                    Meta description
                  </label>
                  <textarea
                    id="np-meta-desc"
                    rows={3}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="mt-1.5 w-full rounded-[3px] border border-[#e2e6ee] bg-surface p-3.5 text-[13px] leading-relaxed text-[#4a5260] transition-colors focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: Visibility + Parent Category + Product Image */}
          <div className="flex flex-col gap-5">
            {/* RIGHT CARD 1: Visibility */}
            <section
              aria-label="Visibility"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5"
            >
              <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#141820]">
                Visibility
              </h3>

              {/* 3 Radio Buttons: Published | Schedule | Hidden */}
              <div
                role="radiogroup"
                aria-label="Product visibility"
                className="mt-3.5 flex flex-wrap items-center gap-4"
              >
                {(["Published", "Schedule", "Hidden"] as const).map((mode) => {
                  const isSelected = visibility === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setVisibility(mode)}
                      className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-[#2b313b] focus-visible:outline-none"
                    >
                      <span
                        className={`inline-flex size-4 items-center justify-center rounded-full border transition-colors ${
                          isSelected
                            ? "border-primary bg-surface"
                            : "border-[#cfd6e2] bg-surface hover:border-primary/60"
                        }`}
                      >
                        {isSelected && (
                          <span className="size-2 rounded-full bg-primary" />
                        )}
                      </span>
                      <span
                        className={
                          isSelected ? "font-semibold text-[#141820]" : ""
                        }
                      >
                        {mode}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Publish Date */}
              <div className="mt-4">
                <label
                  htmlFor="np-publish-date"
                  className="block text-[12.5px] font-semibold text-[#2b313b]"
                >
                  Publish Date
                </label>
                <input
                  id="np-publish-date"
                  type="text"
                  disabled={visibility === "Hidden"}
                  value={publishDateText}
                  onChange={(e) => setPublishDateText(e.target.value)}
                  className="mt-1.5 h-10.5 w-full rounded-[3px] border border-[#e2e6ee] bg-surface px-3.5 font-mono text-[12.5px] text-[#343b46] transition-colors focus:border-primary focus:outline-none disabled:bg-[#f4f6f9] disabled:opacity-55"
                />
                <p className="mt-2 text-[11.5px] leading-relaxed text-[#8b94a3]">
                  {visibility === "Published"
                    ? "Visible immediately across the D smocks storefront."
                    : visibility === "Hidden"
                      ? "Saved as draft and hidden from storefront shoppers."
                      : "The product will not be visible until the specified date."}
                </p>
              </div>
            </section>

            {/* RIGHT CARD 2: Parent Category */}
            <section
              aria-label="Parent Category"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5"
            >
              <h3 className="text-[15.5px] font-semibold tracking-[-0.01em] text-[#141820]">
                Parent Category
              </h3>

              <div className="relative mt-3.5">
                <select
                  aria-label="Parent Category"
                  value={parentCategory}
                  onChange={(e) => setParentCategory(e.target.value)}
                  className="h-10.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#e2e6ee] bg-surface pr-9 pl-3.5 text-[13px] font-medium text-[#141820] transition-colors focus:border-primary focus:outline-none"
                >
                  {PARENT_CATEGORY_OPTIONS.map((parent) => (
                    <option key={parent} value={parent}>
                      {parent}
                    </option>
                  ))}
                </select>
                <MdUnfoldMore className="pointer-events-none absolute top-1/2 right-3 size-4 text-[#5c6574]" />
              </div>

              <p className="mt-2.5 text-[11.5px] leading-relaxed text-[#8b94a3]">
                Select a category that will be the parent of the current one.
              </p>
            </section>

            {/* RIGHT CARD 3: Product Image ✓ */}
            <section
              aria-label="Product Image"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-[15.5px] font-semibold tracking-[-0.01em] text-[#141820]">
                  <span>Product Image</span>
                  <MdCheckCircle className="size-3.5 text-[#7a8394]" />
                </h3>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[3px] border border-[#dfe4ed] bg-[#f4f6f9] px-2.5 text-[11.5px] font-semibold text-[#2b313b] transition-colors hover:border-primary hover:text-primary"
                >
                  <MdOutlineFileUpload className="size-3.5" />
                  <span>Upload</span>
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => applyUploadedFiles(e.target.files)}
                  className="hidden"
                />
              </div>

              {/* Hero Studio Image Slot (supports drag & drop) */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(true);
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingOver(false);
                  applyUploadedFiles(e.dataTransfer.files);
                }}
                className={`relative mt-3.5 aspect-[4/3] w-full overflow-hidden rounded-[3px] border bg-[#f1f3f6] transition-colors ${
                  isDraggingOver
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-[#e6eaf0]"
                }`}
              >
                <Image
                  src={galleryImages[activeSlotIndex]}
                  alt={productName || "Product preview"}
                  width={560}
                  height={420}
                  unoptimized={galleryImages[activeSlotIndex].startsWith(
                    "blob:",
                  )}
                  className="h-full w-full object-cover object-center"
                />
              </div>

              {/* 2-Column Secondary Thumbnails */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                {([1, 2] as const).map((slotIdx) => {
                  const isCurrent = activeSlotIndex === slotIdx;
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      onClick={() => setActiveSlotIndex(slotIdx)}
                      aria-label={`Select gallery slot ${slotIdx + 1}`}
                      className={`group relative aspect-square w-full cursor-pointer overflow-hidden rounded-[3px] border bg-[#f1f3f6] transition-all focus-visible:outline-none ${
                        isCurrent
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-[#e6eaf0] hover:border-primary/50"
                      }`}
                    >
                      <Image
                        src={galleryImages[slotIdx]}
                        alt={`Thumbnail ${slotIdx}`}
                        width={260}
                        height={260}
                        unoptimized={galleryImages[slotIdx].startsWith("blob:")}
                        className="h-full w-full object-cover object-center transition-transform duration-200 ease-[var(--ease-out)] group-hover:scale-[1.03]"
                      />
                    </button>
                  );
                })}
              </div>

              {/* Quick Slot Switcher & Studio Preset Selector */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSlotIndex(0)}
                  className={`h-7.5 shrink-0 cursor-pointer rounded-[2px] px-2 font-mono text-[11px] font-semibold transition-colors ${
                    activeSlotIndex === 0
                      ? "bg-primary/10 text-primary"
                      : "bg-[#f3f5f8] text-[#4a5260] hover:text-[#141820]"
                  }`}
                >
                  Main Slot
                </button>

                <select
                  aria-label="Choose studio photograph for active slot"
                  value={
                    STUDIO_GALLERY_PRESETS.some(
                      (p) => p.src === galleryImages[activeSlotIndex],
                    )
                      ? galleryImages[activeSlotIndex]
                      : ""
                  }
                  onChange={(e) => {
                    const chosen = e.target.value;
                    if (!chosen) return;
                    setGalleryImages((prev) => {
                      const next: [string, string, string] = [...prev];
                      next[activeSlotIndex] = chosen;
                      return next;
                    });
                  }}
                  className="h-7.5 w-full cursor-pointer rounded-[2px] border border-[#dfe4ed] bg-surface px-2 text-[11.5px] font-medium text-[#343b46] focus:border-primary focus:outline-none"
                >
                  <option value="" disabled>
                    Custom uploaded photo
                  </option>
                  {STUDIO_GALLERY_PRESETS.map((opt) => (
                    <option key={opt.src} value={opt.src}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
