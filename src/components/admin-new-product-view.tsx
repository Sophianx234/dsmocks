"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MdAdd,
  MdArrowBack,
  MdArrowForward,
  MdAutoAwesome,
  MdCheck,
  MdChevronLeft,
  MdChevronRight,
  MdClose,
  MdEdit,
  MdKeyboardArrowDown,
  MdLink,
  MdOpenInNew,
  MdOutlineFileUpload,
  MdOutlineVisibility,
  MdRefresh,
  MdStar,
} from "react-icons/md";
import { AdminShell } from "@/components/admin-shell";
import DescriptionRichEditor from "@/components/description-rich-editor";
import { ProductDetailsView } from "@/components/product-details-view";
import {
  getAllKnownProductSlugs,
  INITIAL_ADMIN_PRODUCTS,
  loadCustomAdminProducts,
  prependCustomAdminProduct,
  upsertEditedAdminProduct,
  type AdminProductRow,
  type AdminProductStatus,
} from "@/data/admin-products";
import {
  DEFAULT_CARE_BULLETS,
  DEFAULT_CRAFT_HIGHLIGHTS,
  DEFAULT_DESCRIPTION_HEADLINE,
  DEFAULT_DETAILS_BULLETS,
  DETAIL_COLOR_OPTIONS,
  DETAIL_SIZES,
  getDefaultSizeAndFitBullets,
  type DetailSize,
} from "@/data/product-details";
import {
  PRODUCT_CATEGORIES,
  STANDARD_SIZES,
  type DetailSizeCode,
  type ProductCategory,
  type ProductColorName,
  type ProductDetailColorOption,
  type ProductItem,
  type StandardSize,
} from "@/data/products";
import { ensureUniqueProductSlug, generateProductSlug } from "@/lib/slug";

export type ProductVisibilityMode = "Published" | "Schedule" | "Hidden";
type CatalogBadgeOption = "None" | "Hot" | "Sale";
type AuthoringLowerTab = "Description" | "Additional Information";
type SpecSubTab = "DETAILS" | "SIZE & FIT" | "CARE";

export interface InitialEditProductPayload {
  row: AdminProductRow;
  pdp: ProductItem;
  visibility?: ProductVisibilityMode;
  publishDate?: string | null;
}

export interface AdminNewProductViewProps {
  mode?: "create" | "edit";
  initialEditData?: InitialEditProductPayload;
}

const STUDIO_GALLERY_PRESETS = [
  { label: "Midnight Batakari", src: "/imgs/products/p-3.jpg" },
  { label: "Cobalt Fugu Blouse", src: "/imgs/products/p-7.jpg" },
  { label: "Stripe Textured Tee", src: "/imgs/products/p-14.jpg" },
  { label: "Folded Indigo Set", src: "/imgs/products/p-12.jpg" },
  { label: "Ecru Embroidered Smock", src: "/imgs/products/p-2.jpg" },
  { label: "Ochre Loom Jacket", src: "/imgs/products/p-6.jpg" },
  { label: "Ochre Strip Playsuit", src: "/imgs/products/p-1.jpg" },
  { label: "Handloom Strip Tote", src: "/imgs/products/p-5.jpg" },
  { label: "Structured Indigo Kufi", src: "/imgs/products/p-11.jpg" },
  { label: "Indigo Jumpsuit", src: "/imgs/products/p-10.jpg" },
  { label: "Block Loafer", src: "/imgs/products/p-9.jpg" },
] as const;

const INITIAL_DESCRIPTION_HTML =
  "<p>Hand-loomed on narrow traditional strip looms in Northern Ghana from heavyweight breathable cotton. Each piece begins as hand-spun cotton yarns dyed in small indigo and cobalt batches before being woven into narrow four-inch cloth strips known as <em>fugu</em>.</p><p>Master tailors join the strips edge to edge with reinforced whip seams and finish the neckline with hand-worked geometric embroidery. Because the cotton is dense yet open-spun, air circulates naturally in warm weather while offering substantial structure in cooler evenings.</p>";

function buildFourSlotGallery(
  primaryImage: string,
  gallery?: readonly string[],
): [string, string, string, string] {
  const base = gallery && gallery.length > 0 ? [...gallery] : [primaryImage];
  const fallbackPool = [
    primaryImage,
    "/imgs/products/p-3.jpg",
    "/imgs/products/p-7.jpg",
    "/imgs/products/p-2.jpg",
    "/imgs/products/p-12.jpg",
  ];
  for (const candidate of fallbackPool) {
    if (base.length >= 4) break;
    if (!base.includes(candidate)) {
      base.push(candidate);
    }
  }
  while (base.length < 4) {
    base.push(primaryImage);
  }
  return [base[0], base[1], base[2], base[3]];
}

export function AdminNewProductView({
  mode = "create",
  initialEditData,
}: AdminNewProductViewProps) {
  const isEditMode = mode === "edit" && Boolean(initialEditData);
  const seedRow = initialEditData?.row;
  const seedPdp = initialEditData?.pdp;

  // Top mode: Authoring Canvas vs Live Storefront PDP Preview
  const [workspaceMode, setWorkspaceMode] = useState<"edit" | "preview">(
    "edit",
  );

  // Known slugs from static catalog + local custom rows + D1 rows
  const [d1Slugs, setD1Slugs] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/products")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            available?: boolean;
            products?: Array<{ slug?: string; title?: string }>;
          } | null,
        ) => {
          if (
            cancelled ||
            !payload?.available ||
            !Array.isArray(payload.products)
          ) {
            return;
          }
          const fetchedSlugs = payload.products
            .map((p) => p.slug || (p.title ? generateProductSlug(p.title) : ""))
            .filter(Boolean);
          setD1Slugs(fetchedSlugs);
        },
      )
      .catch(() => {
        // Ignore outside workerd
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Upper Left: 4-Photo PDP Gallery Stage
  const [galleryImages, setGalleryImages] = useState<
    [string, string, string, string]
  >(() =>
    seedPdp
      ? buildFourSlotGallery(seedRow?.image || seedPdp.image, seedPdp.gallery)
      : [
          "/imgs/products/p-3.jpg",
          "/imgs/products/p-7.jpg",
          "/imgs/products/p-14.jpg",
          "/imgs/products/p-12.jpg",
        ],
  );
  const [activeSlotIndex, setActiveSlotIndex] = useState<0 | 1 | 2 | 3>(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [r2UploadBadge, setR2UploadBadge] = useState<string | null>(null);
  const [pendingFilesByUrl, setPendingFilesByUrl] = useState<
    Record<string, File>
  >({});
  const [removedR2Urls, setRemovedR2Urls] = useState<string[]>([]);
  const [hasUnsavedImages, setHasUnsavedImages] = useState(false);
  const pendingUrlsRef = useRef<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Revoke any unrevoked object URLs on unmount to avoid memory leaks
  useEffect(() => {
    const urls = pendingUrlsRef.current;
    return () => {
      urls.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore revoke failures
        }
      });
      urls.clear();
    };
  }, []);

  // Warn before accidentally leaving with unsaved staged image changes
  useEffect(() => {
    if (!hasUnsavedImages) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedImages]);

  // Upper Right: PDP Hero Fields
  const [category, setCategory] = useState<ProductCategory>(
    () => seedRow?.category ?? "Men's Smocks",
  );
  const [availableCategories, setAvailableCategories] = useState<string[]>([
    ...PRODUCT_CATEGORIES,
  ]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/categories", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { categories?: string[] } | null) => {
        if (
          !cancelled &&
          payload?.categories &&
          Array.isArray(payload.categories) &&
          payload.categories.length > 0
        ) {
          setAvailableCategories(payload.categories);
        }
      })
      .catch(() => {
        // Keep default fallback categories
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const [badge, setBadge] = useState<CatalogBadgeOption>(
    () => seedPdp?.badge ?? (isEditMode ? "None" : "Hot"),
  );
  const [visibility, setVisibility] = useState<ProductVisibilityMode>(() => {
    if (initialEditData?.visibility) return initialEditData.visibility;
    if (seedRow) {
      return seedRow.status === "Non Active" ? "Hidden" : "Published";
    }
    return "Published";
  });
  const [publishDateText, setPublishDateText] = useState<string>(
    () => initialEditData?.publishDate || "2026-12-27",
  );

  const [title, setTitle] = useState<string>(
    () => seedRow?.name ?? "Royal Cobalt Ceremonial Batakari",
  );
  const [isSlugManual, setIsSlugManual] = useState<boolean>(false);
  const [manualSlugInput, setManualSlugInput] = useState<string>(
    () => seedRow?.slug ?? "",
  );

  const rawOriginalPrice = seedPdp?.originalPrice;
  const parsedSeedCompare = rawOriginalPrice
    ? Number.parseFloat(rawOriginalPrice.replace(/[^0-9.]/g, ""))
    : Number.NaN;
  const initialParsedCompareAt =
    Number.isNaN(parsedSeedCompare) || parsedSeedCompare <= 0
      ? null
      : parsedSeedCompare;

  const [priceInput, setPriceInput] = useState<string>(() =>
    seedRow ? seedRow.price.toFixed(2) : "124.00",
  );
  const [compareAtInput, setCompareAtInput] = useState<string>(() => {
    if (initialParsedCompareAt) return initialParsedCompareAt.toFixed(2);
    if (seedRow) return (seedRow.price * 1.35).toFixed(2);
    return "167.40";
  });
  const [autoComparePrice, setAutoComparePrice] = useState<boolean>(() => {
    if (!seedRow || !initialParsedCompareAt) return true;
    const autoVal = Number((seedRow.price * 1.35).toFixed(2));
    return Math.abs(initialParsedCompareAt - autoVal) < 0.05;
  });
  const [stockInput, setStockInput] = useState<string>(() =>
    seedRow ? String(seedRow.stock) : "28",
  );

  const [shortDescription, setShortDescription] = useState<string>(
    () =>
      seedPdp?.description ??
      "Full-volume ceremonial northern smock woven in saturated royal cobalt cotton with hand-stitched geometric chest embroidery. Woven on traditional narrow strip looms by master northern artisans for enduring structure and breathability.",
  );

  // Color Swatches
  const [selectedColors, setSelectedColors] = useState<
    ProductDetailColorOption[]
  >(() =>
    seedPdp?.detailColors && seedPdp.detailColors.length > 0
      ? [...seedPdp.detailColors]
      : [
          DETAIL_COLOR_OPTIONS[0],
          DETAIL_COLOR_OPTIONS[4],
          DETAIL_COLOR_OPTIONS[1],
        ],
  );
  const [customColorName, setCustomColorName] = useState<string>("");
  const [customColorHex, setCustomColorHex] = useState<string>("#C88A2E");
  const [showCustomColorForm, setShowCustomColorForm] =
    useState<boolean>(false);

  // Sizes ("S, M, L, XL, XXL, XXXL")
  const [selectedSizes, setSelectedSizes] = useState<DetailSize[]>(() => {
    if (seedPdp?.detailSizes && seedPdp.detailSizes.length > 0) {
      return [...(seedPdp.detailSizes as DetailSize[])];
    }
    if (seedRow && seedRow.sizes.length > 0) {
      return [...(seedRow.sizes as DetailSize[])];
    }
    return ["M", "L", "XL", "XXL", "XXXL"];
  });

  // SKU & Tags (in edit mode, preserve existing SKU by default)
  const [isSkuManual, setIsSkuManual] = useState<boolean>(() =>
    Boolean(seedRow?.productId),
  );
  const [manualSkuInput, setManualSkuInput] = useState<string>(
    () => seedRow?.productId ?? "",
  );
  const [tags, setTags] = useState<string[]>(() =>
    seedPdp?.tags && seedPdp.tags.length > 0
      ? [...seedPdp.tags]
      : ["Men Smocks", "Cobalt Blue", "Indigo", "Handwoven", "Heritage"],
  );
  const [newTagInput, setNewTagInput] = useState<string>("");

  // Lower Tabs: Description | Additional Information
  const [lowerTab, setLowerTab] = useState<AuthoringLowerTab>("Description");

  // Tab 1: Description
  const [descriptionHeadline, setDescriptionHeadline] = useState<string>(
    () => seedPdp?.descriptionHeadline || DEFAULT_DESCRIPTION_HEADLINE,
  );
  const [descriptionHtml, setDescriptionHtml] = useState<string>(
    () => seedPdp?.descriptionHtml || INITIAL_DESCRIPTION_HTML,
  );
  const [editorResetSeed, setEditorResetSeed] = useState<number>(0);
  const [craftHighlights, setCraftHighlights] = useState<string[]>(() =>
    seedPdp?.craftHighlights && seedPdp.craftHighlights.length > 0
      ? [...seedPdp.craftHighlights]
      : [...DEFAULT_CRAFT_HIGHLIGHTS],
  );

  // Tab 2: Additional Information (DETAILS | SIZE & FIT | CARE + BEYOND COMPARE)
  const [specSubTab, setSpecSubTab] = useState<SpecSubTab>("DETAILS");
  const [detailsBullets, setDetailsBullets] = useState<string[]>(() =>
    seedPdp?.detailsBullets && seedPdp.detailsBullets.length > 0
      ? [...seedPdp.detailsBullets]
      : [...DEFAULT_DETAILS_BULLETS],
  );
  const [sizeAndFitBullets, setSizeAndFitBullets] = useState<string[]>(() =>
    seedPdp?.sizeAndFitBullets && seedPdp.sizeAndFitBullets.length > 0
      ? [...seedPdp.sizeAndFitBullets]
      : getDefaultSizeAndFitBullets(
          seedRow?.category ?? "Men's Smocks",
          seedRow?.sizes ?? ["M", "L", "XL", "XXL", "XXXL"],
          ["Indigo", "Cobalt Blue", "Natural Ecru"],
          seedRow?.productId ?? "DSM02095MEN",
        ),
  );
  const [careBullets, setCareBullets] = useState<string[]>(() =>
    seedPdp?.careBullets && seedPdp.careBullets.length > 0
      ? [...seedPdp.careBullets]
      : [...DEFAULT_CARE_BULLETS],
  );
  const [newBulletInput, setNewBulletInput] = useState<string>("");

  // BEYOND COMPARE Matrix controls
  const [autoBeyondCompare, setAutoBeyondCompare] = useState<boolean>(() => {
    if (!seedRow || !seedPdp?.beyondCompare) return true;
    const expectedBoutique = Math.round(seedRow.price * 2.85);
    return seedPdp.beyondCompare.boutiquePrice === expectedBoutique;
  });
  const [boutiquePriceInput, setBoutiquePriceInput] = useState<string>(() =>
    seedPdp?.beyondCompare
      ? String(seedPdp.beyondCompare.boutiquePrice)
      : "353",
  );
  const [importPriceInput, setImportPriceInput] = useState<string>(() =>
    seedPdp?.beyondCompare ? String(seedPdp.beyondCompare.importPrice) : "694",
  );
  const [couturePriceInput, setCouturePriceInput] = useState<string>(() =>
    seedPdp?.beyondCompare
      ? String(seedPdp.beyondCompare.couturePrice)
      : "1042",
  );
  const [freeShipping, setFreeShipping] = useState<boolean>(
    () => seedPdp?.beyondCompare?.freeShipping ?? true,
  );
  const [returnWindowDaysInput, setReturnWindowDaysInput] = useState<string>(
    () =>
      seedPdp?.beyondCompare
        ? String(seedPdp.beyondCompare.returnWindowDays)
        : "365",
  );

  // Submission & feedback states
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [savedProduct, setSavedProduct] = useState<AdminProductRow | null>(
    null,
  );
  const [persistedToCloudflareD1, setPersistedToCloudflareD1] =
    useState<boolean>(false);
  const [duplicateNotice, setDuplicateNotice] = useState<string | null>(null);

  // Derived numeric values
  const parsedPrice = useMemo(() => {
    const val = Number.parseFloat(priceInput.replace(/[^0-9.]/g, ""));
    return Number.isNaN(val) || val <= 0 ? 0 : Number(val.toFixed(2));
  }, [priceInput]);

  const effectiveCompareAt = useMemo(() => {
    if (autoComparePrice) {
      return parsedPrice > 0 ? Number((parsedPrice * 1.35).toFixed(2)) : 0;
    }
    const val = Number.parseFloat(compareAtInput.replace(/[^0-9.]/g, ""));
    return Number.isNaN(val) || val <= 0 ? 0 : Number(val.toFixed(2));
  }, [autoComparePrice, compareAtInput, parsedPrice]);

  const parsedStock = useMemo(() => {
    const val = Number.parseInt(stockInput, 10);
    return Number.isNaN(val) || val < 0 ? 0 : val;
  }, [stockInput]);

  // Live collision-free automatic slug calculation
  // In Edit Mode, exclude this product's own original slug so it never collides with itself!
  const ownOriginalSlug = seedRow?.slug?.trim().toLowerCase() ?? "";

  const allExistingSlugs = useMemo(() => {
    const combined = [...getAllKnownProductSlugs(), ...d1Slugs];
    if (!isEditMode || !ownOriginalSlug) return combined;
    return combined.filter((s) => s.trim().toLowerCase() !== ownOriginalSlug);
  }, [d1Slugs, isEditMode, ownOriginalSlug]);

  const resolvedSlug = useMemo(() => {
    if (isSlugManual && manualSlugInput.trim()) {
      return ensureUniqueProductSlug(manualSlugInput, allExistingSlugs);
    }
    // If editing and title hasn't changed from original seed title, preserve original slug
    if (
      isEditMode &&
      seedRow &&
      title.trim().toLowerCase() === seedRow.name.trim().toLowerCase() &&
      ownOriginalSlug
    ) {
      return ownOriginalSlug;
    }
    return ensureUniqueProductSlug(
      title.trim() || "handwoven-smock",
      allExistingSlugs,
    );
  }, [
    isSlugManual,
    manualSlugInput,
    isEditMode,
    seedRow,
    title,
    ownOriginalSlug,
    allExistingSlugs,
  ]);

  // Auto-generated SKU matching PDP convention (or preserved SKU in edit mode)
  const resolvedSku = useMemo(() => {
    if (isSkuManual && manualSkuInput.trim()) {
      return manualSkuInput.trim().toUpperCase();
    }
    if (isEditMode && seedRow?.productId) {
      return seedRow.productId;
    }
    const customCount =
      typeof window !== "undefined" ? loadCustomAdminProducts().length : 0;
    const serial = String(20 + customCount + d1Slugs.length).padStart(3, "0");
    const catCode = category
      .replace(/[^a-zA-Z]/g, "")
      .slice(0, 3)
      .toUpperCase()
      .padEnd(3, "X");
    return `DSM${serial}95${catCode}`;
  }, [
    isSkuManual,
    manualSkuInput,
    isEditMode,
    seedRow,
    category,
    d1Slugs.length,
  ]);

  // Beyond Compare resolved numbers
  const beyondCompareValues = useMemo(() => {
    const base = parsedPrice > 0 ? parsedPrice : 100;
    const boutique = autoBeyondCompare
      ? Math.round(base * 2.85)
      : Math.max(1, Math.round(Number(boutiquePriceInput) || base * 2.85));
    const atelierImport = autoBeyondCompare
      ? Math.round(base * 5.6)
      : Math.max(1, Math.round(Number(importPriceInput) || base * 5.6));
    const couture = autoBeyondCompare
      ? Math.round(base * 8.4)
      : Math.max(1, Math.round(Number(couturePriceInput) || base * 8.4));
    const returnsDays = Math.max(
      0,
      Number.parseInt(returnWindowDaysInput, 10) || 365,
    );

    return {
      boutiquePrice: boutique,
      importPrice: atelierImport,
      couturePrice: couture,
      freeShipping,
      returnWindowDays: returnsDays,
    };
  }, [
    parsedPrice,
    autoBeyondCompare,
    boutiquePriceInput,
    importPriceInput,
    couturePriceInput,
    freeShipping,
    returnWindowDaysInput,
  ]);

  // Build live ProductItem for 1:1 Storefront PDP Preview & persistence
  const liveDraftProductItem = useMemo<ProductItem>(() => {
    const safePrice = parsedPrice > 0 ? parsedPrice : 98;
    const standardSizes: StandardSize[] = selectedSizes.filter(
      (s): s is StandardSize => STANDARD_SIZES.includes(s as StandardSize),
    );
    const activeColors =
      selectedColors.length > 0 ? selectedColors : [DETAIL_COLOR_OPTIONS[0]];

    return {
      id: seedRow?.uid || `draft-${resolvedSlug}`,
      slug: resolvedSlug,
      sku: resolvedSku,
      title: title.trim() || "Untitled Handloom Garment",
      image: galleryImages[0],
      gallery: [...galleryImages],
      badge: badge === "None" ? undefined : badge,
      rating: seedPdp?.rating ?? 5,
      reviewScore: seedPdp?.reviewScore ?? 4.8,
      reviewCount: seedPdp?.reviewCount ?? 245,
      price: `£${safePrice.toFixed(2)}`,
      numericPrice: safePrice,
      originalPrice:
        effectiveCompareAt > safePrice
          ? `£${effectiveCompareAt.toFixed(2)}`
          : undefined,
      swatches: activeColors.map((c) => ({ name: c.name, hex: c.hex })),
      detailColors: activeColors,
      detailSizes:
        selectedSizes.length > 0
          ? (selectedSizes as DetailSizeCode[])
          : ["M", "L", "XL"],
      tags: tags.length > 0 ? tags : ["Handwoven", "Heritage"],
      stock: visibility === "Hidden" ? 0 : parsedStock,
      tabs: seedPdp?.tabs ?? ["New Arrivals", "Best Seller"],
      category,
      sizes: standardSizes.length > 0 ? standardSizes : ["M", "L", "XL"],
      colors: ["Indigo"] as readonly ProductColorName[],
      description:
        shortDescription.trim() ||
        "Hand-loomed on narrow traditional strip looms in Northern Ghana.",
      descriptionHeadline:
        descriptionHeadline.trim() || DEFAULT_DESCRIPTION_HEADLINE,
      descriptionHtml,
      craftHighlights: craftHighlights.filter((b) => b.trim().length > 0),
      detailsBullets: detailsBullets.filter((b) => b.trim().length > 0),
      sizeAndFitBullets: sizeAndFitBullets.filter((b) => b.trim().length > 0),
      careBullets: careBullets.filter((b) => b.trim().length > 0),
      beyondCompare: beyondCompareValues,
      popularity: seedPdp?.popularity ?? 96,
      arrivalOrder: seedPdp?.arrivalOrder ?? 0,
    };
  }, [
    parsedPrice,
    selectedSizes,
    selectedColors,
    seedRow,
    seedPdp,
    resolvedSlug,
    resolvedSku,
    title,
    galleryImages,
    badge,
    effectiveCompareAt,
    tags,
    visibility,
    parsedStock,
    category,
    shortDescription,
    descriptionHeadline,
    descriptionHtml,
    craftHighlights,
    detailsBullets,
    sizeAndFitBullets,
    careBullets,
    beyondCompareValues,
  ]);

  // Stage up to 4 total photos locally with instant preview; actual upload happens on Save Changes
  const applyUploadedFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const imageFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      if (files[i].type.startsWith("image/")) {
        imageFiles.push(files[i]);
      }
    }
    if (imageFiles.length === 0) return;

    const emptySlots = ([0, 1, 2, 3] as const).filter(
      (idx) => galleryImages[idx].trim().length === 0,
    );

    if (emptySlots.length === 0) {
      setFormError(
        "Maximum of 4 images reached — remove one image before adding another.",
      );
      return;
    }

    setFormError(null);
    const filesToAttach = imageFiles.slice(0, emptySlots.length);
    const skippedCount = imageFiles.length - filesToAttach.length;

    const newEntries: Array<{ url: string; file: File; slotIdx: 0 | 1 | 2 | 3 }> =
      filesToAttach.map((file, i) => {
        const previewUrl = URL.createObjectURL(file);
        pendingUrlsRef.current.add(previewUrl);
        return { url: previewUrl, file, slotIdx: emptySlots[i] };
      });

    setPendingFilesByUrl((prev) => {
      const next = { ...prev };
      for (const entry of newEntries) {
        next[entry.url] = entry.file;
      }
      return next;
    });

    setGalleryImages((prev) => {
      const next: [string, string, string, string] = [...prev];
      for (const entry of newEntries) {
        next[entry.slotIdx] = entry.url;
      }
      return next;
    });

    setActiveSlotIndex(newEntries[0].slotIdx);
    setHasUnsavedImages(true);
    setR2UploadBadge(
      skippedCount > 0
        ? `Added ${newEntries.length} ${newEntries.length === 1 ? "image" : "images"} (max 4 reached; ${skippedCount} skipped) — click Save to upload`
        : `${newEntries.length} ${newEntries.length === 1 ? "image" : "images"} ready — click Save to upload`,
    );
  };

  const handleRemoveImageSlot = (slotIdx: 0 | 1 | 2 | 3) => {
    const removedUrl = galleryImages[slotIdx];
    if (removedUrl && removedUrl.startsWith("blob:")) {
      pendingUrlsRef.current.delete(removedUrl);
      try {
        URL.revokeObjectURL(removedUrl);
      } catch {
        // Ignore revoke errors
      }
      setPendingFilesByUrl((prev) => {
        const next = { ...prev };
        delete next[removedUrl];
        return next;
      });
    } else if (removedUrl && removedUrl.startsWith("/api/media/")) {
      setRemovedR2Urls((prev) =>
        prev.includes(removedUrl) ? prev : [...prev, removedUrl],
      );
    }

    setGalleryImages((prev) => {
      const kept = prev.filter((_, idx) => idx !== slotIdx && prev[idx].trim().length > 0);
      const next: [string, string, string, string] = [
        kept[0] ?? "",
        kept[1] ?? "",
        kept[2] ?? "",
        kept[3] ?? "",
      ];
      return next;
    });

    setActiveSlotIndex((prev) => {
      if (prev === slotIdx) return 0;
      return prev > slotIdx ? ((prev - 1) as 0 | 1 | 2 | 3) : prev;
    });

    setFormError(null);
    setHasUnsavedImages(true);
    setR2UploadBadge(
      removedUrl && removedUrl.startsWith("/api/media/")
        ? "Image marked for removal from storage — click Save to apply"
        : "Image removed — click Save to apply changes",
    );
  };

  const toggleColorOption = (option: ProductDetailColorOption) => {
    setSelectedColors((prev) => {
      const exists = prev.some(
        (c) => c.name.toLowerCase() === option.name.toLowerCase(),
      );
      if (exists) {
        return prev.length > 1
          ? prev.filter(
              (c) => c.name.toLowerCase() !== option.name.toLowerCase(),
            )
          : prev;
      }
      return [...prev, option];
    });
  };

  const handleAddCustomColor = () => {
    const cleanName = customColorName.trim();
    if (!cleanName) return;
    const isLightHex =
      customColorHex.toLowerCase() === "#ffffff" ||
      customColorHex.toLowerCase() === "#efece6";
    const newSwatch: ProductDetailColorOption = {
      name: cleanName,
      hex: customColorHex,
      border: isLightHex,
    };
    setSelectedColors((prev) => {
      const filtered = prev.filter(
        (c) => c.name.toLowerCase() !== cleanName.toLowerCase(),
      );
      return [...filtered, newSwatch];
    });
    setCustomColorName("");
    setShowCustomColorForm(false);
  };

  const toggleDetailSize = (sz: DetailSize) => {
    setSelectedSizes((prev) => {
      const exists = prev.includes(sz);
      if (exists) {
        return prev.length > 1 ? prev.filter((s) => s !== sz) : prev;
      }
      return DETAIL_SIZES.filter((d) => prev.includes(d) || d === sz);
    });
  };

  const handleAddTag = () => {
    const clean = newTagInput.trim();
    if (!clean) return;
    if (!tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setTags((prev) => [...prev, clean]);
    }
    setNewTagInput("");
  };

  const activeBullets =
    specSubTab === "DETAILS"
      ? detailsBullets
      : specSubTab === "SIZE & FIT"
        ? sizeAndFitBullets
        : careBullets;

  const updateActiveBullets = (updater: (prev: string[]) => string[]) => {
    if (specSubTab === "DETAILS") {
      setDetailsBullets(updater);
    } else if (specSubTab === "SIZE & FIT") {
      setSizeAndFitBullets(updater);
    } else {
      setCareBullets(updater);
    }
  };

  const handleDuplicateDraft = () => {
    const trimmed = title.trim() || "Untitled Handloom Piece";
    const nextTitle = trimmed.endsWith("(Edition II)")
      ? `${trimmed} Copy`
      : `${trimmed} (Edition II)`;
    setTitle(nextTitle);
    setIsSlugManual(false);
    setIsSkuManual(false);
    setSavedProduct(null);
    setFormError(null);
    setEditorResetSeed((prev) => prev + 1);
    setDuplicateNotice("Prepared variant copy with a fresh auto-slug");
    window.setTimeout(() => setDuplicateNotice(null), 2800);
  };

  const handleSaveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setFormError("Please enter a Product Title before saving.");
      return;
    }
    if (parsedPrice <= 0) {
      setFormError("Please enter a valid Active Price greater than £0.00.");
      return;
    }
    if (selectedSizes.length === 0) {
      setFormError("Select at least one size (S – XXXL) for the product page.");
      return;
    }

    const nonEmptySlots = galleryImages.filter((url) => url.trim().length > 0);
    if (nonEmptySlots.length === 0) {
      setFormError("Add at least one product image before saving.");
      return;
    }

    setFormError(null);
    setIsSaving(true);

    // Upload only newly staged local files right before persisting the product
    const finalGallery: [string, string, string, string] = [...galleryImages];
    const stagedEntries = finalGallery
      .map((url, idx) => ({ url, idx, file: pendingFilesByUrl[url] }))
      .filter(
        (entry): entry is { url: string; idx: number; file: File } =>
          Boolean(entry.url && entry.file),
      );

    if (stagedEntries.length > 0) {
      setIsUploadingMedia(true);
      try {
        for (const entry of stagedEntries) {
          const fd = new FormData();
          fd.append("file", entry.file);
          const uploadRes = await fetch("/api/media", {
            method: "POST",
            body: fd,
          });
          if (!uploadRes.ok) {
            throw new Error(`Failed to upload ${entry.file.name}.`);
          }
          const uploadPayload = (await uploadRes.json()) as {
            ok?: boolean;
            url?: string;
            error?: string;
          };
          if (!uploadPayload.ok || !uploadPayload.url) {
            throw new Error(
              uploadPayload.error || `Failed to upload ${entry.file.name}.`,
            );
          }
          finalGallery[entry.idx] = uploadPayload.url;
        }
      } catch (err) {
        setIsUploadingMedia(false);
        setIsSaving(false);
        setFormError(
          err instanceof Error
            ? err.message
            : "Image upload failed. Please try saving again.",
        );
        return;
      }
      setIsUploadingMedia(false);
    }

    const cleanedGallery = finalGallery.filter((url) => url.trim().length > 0);
    const resolvedPrimaryImage = cleanedGallery[0] || finalGallery[0];

    const existingCustom = loadCustomAdminProducts();
    const serial = INITIAL_ADMIN_PRODUCTS.length + existingCustom.length + 1;
    const mappedStatus: AdminProductStatus =
      visibility === "Hidden" ? "Non Active" : "Active";

    let finalId =
      isEditMode && seedRow ? seedRow.uid : `prod-${serial}-${resolvedSlug}`;
    let finalSlug = resolvedSlug;
    let finalSku = resolvedSku;
    let d1Saved = false;

    const payloadBody = {
      id: finalId,
      originalId: seedRow?.uid,
      originalSlug: seedRow?.slug,
      originalSku: seedRow?.productId,
      slug: resolvedSlug,
      sku: finalSku,
      title: cleanTitle,
      category,
      badge: badge === "None" ? null : badge,
      price: parsedPrice,
      compareAtPrice: effectiveCompareAt > 0 ? effectiveCompareAt : undefined,
      shortDescription: shortDescription.trim(),
      primaryImageUrl: resolvedPrimaryImage,
      gallery: cleanedGallery,
      colors: selectedColors,
      sizes: selectedSizes,
      tags,
      stock: visibility === "Hidden" ? 0 : parsedStock,
      status: mappedStatus,
      visibility,
      publishDate: visibility === "Schedule" ? publishDateText : null,
      descriptionHeadline: descriptionHeadline.trim(),
      descriptionHtml,
      craftHighlights: craftHighlights.filter((b) => b.trim().length > 0),
      detailsBullets: detailsBullets.filter((b) => b.trim().length > 0),
      sizeAndFitBullets: sizeAndFitBullets.filter((b) => b.trim().length > 0),
      careBullets: careBullets.filter((b) => b.trim().length > 0),
      beyondCompare: beyondCompareValues,
    };

    try {
      const endpoint =
        isEditMode && seedRow
          ? `/api/products/${encodeURIComponent(seedRow.slug || seedRow.uid)}`
          : "/api/products";
      const res = await fetch(endpoint, {
        method: isEditMode ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          persistedToD1?: boolean;
          id?: string;
          slug?: string;
          sku?: string;
        };
        d1Saved = Boolean(data.persistedToD1);
        if (data.id) finalId = data.id;
        if (data.slug) {
          finalSlug = data.slug;
          setD1Slugs((prev) =>
            prev.includes(data.slug as string)
              ? prev
              : [...prev, data.slug as string],
          );
        }
        if (data.sku) finalSku = data.sku;
      }
    } catch {
      // Graceful local fallback when running outside workerd
    }

    const standardSizes: StandardSize[] = selectedSizes.filter(
      (s): s is StandardSize => STANDARD_SIZES.includes(s as StandardSize),
    );

    const savedPdpItem: ProductItem = {
      ...liveDraftProductItem,
      id: finalId,
      slug: finalSlug,
      sku: finalSku,
    };

    const nextAdminRow: AdminProductRow = {
      uid: finalId,
      productId: finalSku,
      slug: finalSlug,
      storefrontId: seedRow?.storefrontId || finalSlug,
      name: cleanTitle,
      category,
      price: parsedPrice,
      stock: visibility === "Hidden" ? 0 : parsedStock,
      sizes: standardSizes.length > 0 ? standardSizes : ["M", "L", "XL"],
      status: mappedStatus,
      image: resolvedPrimaryImage,
      updatedAt: "Dec 21, 2026",
      pdpProduct: {
        ...savedPdpItem,
        image: resolvedPrimaryImage,
        gallery: cleanedGallery,
      },
    };

    if (isEditMode && seedRow) {
      upsertEditedAdminProduct(nextAdminRow, seedRow.uid, seedRow.slug);
    } else {
      prependCustomAdminProduct(nextAdminRow);
    }

    // Replace temporary blob preview URLs with permanent R2 URLs and revoke old blobs
    if (stagedEntries.length > 0) {
      for (const entry of stagedEntries) {
        pendingUrlsRef.current.delete(entry.url);
        try {
          URL.revokeObjectURL(entry.url);
        } catch {
          // Ignore revoke failures
        }
      }
      setPendingFilesByUrl({});
      setGalleryImages([
        cleanedGallery[0] ?? "",
        cleanedGallery[1] ?? "",
        cleanedGallery[2] ?? "",
        cleanedGallery[3] ?? "",
      ]);
    }

    // Delete any removed/replaced R2 images after product save succeeds
    if (removedR2Urls.length > 0) {
      const remainingSet = new Set(cleanedGallery);
      const toDelete = removedR2Urls.filter(
        (url) => url.startsWith("/api/media/") && !remainingSet.has(url),
      );
      await Promise.allSettled(
        toDelete.map((url) =>
          fetch(url, {
            method: "DELETE",
          }),
        ),
      );
      setRemovedR2Urls([]);
    }

    setHasUnsavedImages(false);
    setR2UploadBadge(null);

    setPersistedToCloudflareD1(d1Saved);
    setSavedProduct(nextAdminRow);
    setIsSaving(false);
  };

  const boutiqueSavings = Math.max(
    0,
    Math.round(
      ((beyondCompareValues.boutiquePrice - (parsedPrice || 1)) /
        beyondCompareValues.boutiquePrice) *
        100,
    ),
  );
  const importSavings = Math.max(
    0,
    Math.round(
      ((beyondCompareValues.importPrice - (parsedPrice || 1)) /
        beyondCompareValues.importPrice) *
        100,
    ),
  );
  const coutureSavings = Math.max(
    0,
    Math.round(
      ((beyondCompareValues.couturePrice - (parsedPrice || 1)) /
        beyondCompareValues.couturePrice) *
        100,
    ),
  );

  return (
    <AdminShell activeSection="Products">
      <form onSubmit={handleSaveProduct} className="flex flex-col gap-5">
        {/* TOP PAGE BAR: Title + Breadcrumb + Authoring/Preview Switch + Save */}
        <div className="flex flex-col justify-between gap-4 rounded-[4px] border border-[#e6eaf0] bg-surface px-5 py-4 lg:flex-row lg:items-center lg:px-6">
          <div className="flex flex-wrap items-baseline gap-2">
            {isEditMode && (
              <Link
                href="/admin/products"
                aria-label="Back to List Product"
                className="mr-1 inline-flex size-8 items-center justify-center self-center rounded-[3px] border border-[#dfe4ed] bg-[#f4f6f9] text-[#2b313b] transition-colors hover:border-primary hover:text-primary"
              >
                <MdArrowBack className="size-4" />
              </Link>
            )}
            <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[#141820] sm:text-[23px]">
              {isEditMode ? "Edit Product" : "Add New Product"}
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
              <span className="max-w-[230px] truncate text-[#6e7785]">
                {isEditMode
                  ? seedRow?.name || "Edit Product"
                  : "New Product (PDP Studio)"}
              </span>
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {duplicateNotice && (
              <span className="rounded-[3px] bg-primary/[0.08] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-primary">
                {duplicateNotice}
              </span>
            )}

            {/* Mode Switcher: Authoring vs Live Storefront PDP Preview */}
            <div
              role="tablist"
              aria-label="Editor view mode"
              className="inline-flex h-10 items-center rounded-[3px] border border-[#dfe4ed] bg-[#f4f6f9] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === "edit"}
                onClick={() => setWorkspaceMode("edit")}
                className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-[2px] px-3 text-[12px] font-semibold transition-colors ${
                  workspaceMode === "edit"
                    ? "bg-surface text-[#141820] shadow-2xs"
                    : "text-[#5c6574] hover:text-[#141820]"
                }`}
              >
                <MdEdit className="size-3.5" />
                <span>PDP Builder</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === "preview"}
                onClick={() => setWorkspaceMode("preview")}
                className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-[2px] px-3 text-[12px] font-semibold transition-colors ${
                  workspaceMode === "preview"
                    ? "bg-surface text-primary shadow-2xs"
                    : "text-[#5c6574] hover:text-[#141820]"
                }`}
              >
                <MdOutlineVisibility className="size-3.5" />
                <span>Preview Storefront</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleDuplicateDraft}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] border border-[#dfe4ed] bg-[#eef1f6] px-4 text-[13px] font-semibold text-[#4a5260] transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#e3e7ef] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[#141820]"
            >
              Duplicate
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[3px] bg-primary px-5.5 text-[13px] font-semibold text-primary-foreground shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-60 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
            >
              {isSaving
                ? isUploadingMedia
                  ? "Uploading images..."
                  : isEditMode
                    ? "Saving changes..."
                    : "Publishing..."
                : isEditMode
                  ? "Save Changes"
                  : "Save Product"}
            </button>
          </div>
        </div>

        {/* ERROR OR SAVED SLUG BANNER */}
        {formError && (
          <div className="rounded-[4px] border border-[#f8caca] bg-[#fff5f5] px-4 py-3 text-[13px] font-medium text-[#b91c1c]">
            {formError}
          </div>
        )}

        {savedProduct && (
          <div className="flex flex-col justify-between gap-3 rounded-[4px] border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3.5 text-[13px] sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-[#15803d] sm:items-center">
              <MdCheck className="mt-0.5 size-4.5 shrink-0 sm:mt-0" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  {isEditMode ? "Updated" : "Published"}{" "}
                  <strong className="font-semibold">{savedProduct.name}</strong>{" "}
                  {persistedToCloudflareD1
                    ? "in Cloudflare D1"
                    : "in catalog"}{" "}
                  — active slug:
                </span>
                <code className="rounded-[2px] border border-[#86efac] bg-white px-2 py-0.5 font-mono text-[12px] font-semibold text-[#166534]">
                  /shop/{savedProduct.slug}
                </code>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/shop/${savedProduct.slug}`}
                className="inline-flex items-center gap-1.5 rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground transition-colors hover:bg-[#054aa3]"
              >
                <span>Open Storefront PDP</span>
                <MdOpenInNew className="size-3.5" />
              </Link>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1 font-semibold text-[#15803d] hover:underline"
              >
                <span>Back to Product List</span>
                <MdArrowForward className="size-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* LIVE STOREFRONT PREVIEW MODE */}
        {workspaceMode === "preview" ? (
          <div className="overflow-hidden rounded-[4px] border border-[#e6eaf0] bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eaf0] bg-[#f8f9fb] px-5 py-2.5 text-[12px]">
              <div className="flex items-center gap-2 text-[#4a5260]">
                <MdLink className="size-4 text-primary" />
                <span>Live Storefront URL Preview:</span>
                <code className="rounded-[2px] bg-primary/[0.08] px-2 py-0.5 font-mono text-[11.5px] font-semibold text-primary">
                  /shop/{resolvedSlug}
                </code>
              </div>
              <span className="font-mono text-[11px] text-[#7a8394]">
                SKU: {resolvedSku}
              </span>
            </div>
            <ProductDetailsView product={liveDraftProductItem} />
          </div>
        ) : (
          <>
            {/* ==============================================================
                SECTION 1: UPPER 2-COLUMN HERO BUILDER (1:1 WITH STOREFRONT PDP)
               ============================================================== */}
            <section
              aria-label="Product hero configuration"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface p-5 sm:p-7"
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-[44%_1fr] lg:items-start xl:gap-11">
                {/* LEFT COLUMN: 4-Photo PDP Image Stage + 4 Thumbnails */}
                <div className="flex flex-col">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-semibold text-[#181d25]">
                        PDP 4-Photo Gallery
                      </span>
                      <span className="rounded-[2px] bg-[#f1f4f9] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#5c6574]">
                        Slot {activeSlotIndex + 1}/4
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={
                        isUploadingMedia ||
                        isSaving ||
                        galleryImages.filter((u) => u.trim().length > 0)
                          .length >= 4
                      }
                      onClick={() => fileInputRef.current?.click()}
                      title={
                        galleryImages.filter((u) => u.trim().length > 0)
                          .length >= 4
                          ? "Maximum of 4 images reached — remove one to add another"
                          : "Add up to 4 product images"
                      }
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#dfe4ed] bg-[#f4f6f9] px-3 text-[11.5px] font-semibold text-[#181d25] transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      <MdOutlineFileUpload className="size-4" />
                      <span>
                        {isUploadingMedia
                          ? "Uploading..."
                          : galleryImages.filter((u) => u.trim().length > 0)
                                .length >= 4
                            ? "Max 4 Images"
                            : "Add Image"}
                      </span>
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        applyUploadedFiles(e.target.files);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </div>

                  {r2UploadBadge && (
                    <p className="mb-2.5 rounded-[2px] bg-[#e6f7ee] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#15803d]">
                      {r2UploadBadge}
                    </p>
                  )}

                  {/* Main Aspect-[4/4.45] Stage matching ProductDetailsView */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingOver(true);
                    }}
                    onDragLeave={() => setIsDraggingOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingOver(false);
                      void applyUploadedFiles(e.dataTransfer.files);
                    }}
                    className={`relative aspect-[4/4.45] w-full overflow-hidden bg-[#eeeeef] transition-shadow ${
                      isDraggingOver ? "ring-2 ring-primary" : ""
                    }`}
                  >
                    {galleryImages[activeSlotIndex] ? (
                      <Image
                        src={galleryImages[activeSlotIndex]}
                        alt={`${title || "Product"} — slot ${activeSlotIndex + 1}`}
                        width={900}
                        height={1000}
                        unoptimized={
                          galleryImages[activeSlotIndex].startsWith("blob:") ||
                          galleryImages[activeSlotIndex].startsWith("/api/media/")
                        }
                        className="h-full w-full object-cover object-center"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 px-6 text-center text-[#6d7685] transition-colors hover:text-primary"
                      >
                        <MdOutlineFileUpload className="size-8" />
                        <span className="text-[13px] font-semibold">
                          Click Add Image or drag &amp; drop photos here
                        </span>
                      </button>
                    )}

                    {galleryImages[activeSlotIndex] && (
                      <button
                        type="button"
                        onClick={() => handleRemoveImageSlot(activeSlotIndex)}
                        aria-label={`Remove image in slot ${activeSlotIndex + 1}`}
                        title="Remove image"
                        className="absolute top-3.5 right-3.5 z-10 inline-flex size-8 cursor-pointer items-center justify-center rounded-[2px] bg-[#141820]/75 text-white shadow-sm backdrop-blur-xs transition-colors hover:bg-[#c83232]"
                      >
                        <MdClose className="size-4.5" />
                      </button>
                    )}

                    {galleryImages[activeSlotIndex] &&
                      pendingFilesByUrl[galleryImages[activeSlotIndex]] && (
                        <span className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center rounded-[2px] bg-[#f59e0b] px-2 py-0.5 font-mono text-[10px] font-semibold text-white shadow-xs">
                          Pending upload
                        </span>
                      )}

                    {/* Left Square Arrow (Primary #0656BE fill — identical to PDP) */}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlotIndex(
                          (prev) => ((prev - 1 + 4) % 4) as 0 | 1 | 2 | 3,
                        )
                      }
                      aria-label="Previous gallery slot"
                      className="absolute top-1/2 left-3.5 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[2px] bg-primary text-primary-foreground shadow-sm transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-95 sm:size-10 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[#054aa3]"
                    >
                      <MdChevronLeft className="size-5.5" />
                    </button>

                    {/* Right Square Arrow (White fill — identical to PDP) */}
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlotIndex(
                          (prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3,
                        )
                      }
                      aria-label="Next gallery slot"
                      className="absolute top-1/2 right-3.5 z-10 inline-flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[2px] bg-surface text-[#181d25] shadow-sm transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] active:scale-95 sm:size-10 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary-foreground"
                    >
                      <MdChevronRight className="size-5.5" />
                    </button>

                    {badge !== "None" && (
                      <span
                        className={`absolute top-3.5 left-3.5 z-10 inline-flex items-center rounded-[2px] px-2.5 py-[3px] text-[10.5px] leading-none font-semibold text-white ${
                          badge === "Hot" ? "bg-[#e81b60]" : "bg-[#f68c74]"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </div>

                  {/* 4-Thumbnail Strip (grid-cols-4 gap-3 — identical to PDP) */}
                  <div className="mt-3 grid grid-cols-4 gap-3">
                    {([0, 1, 2, 3] as const).map((slotIdx) => {
                      const isSelected = slotIdx === activeSlotIndex;
                      const slotUrl = galleryImages[slotIdx];
                      const isPending = Boolean(slotUrl && pendingFilesByUrl[slotUrl]);
                      return (
                        <div key={slotIdx} className="group relative aspect-[4/4.45]">
                          <button
                            type="button"
                            onClick={() => setActiveSlotIndex(slotIdx)}
                            aria-label={`Select photo slot ${slotIdx + 1}`}
                            aria-pressed={isSelected}
                            className={`relative h-full w-full cursor-pointer overflow-hidden bg-[#eeeeef] transition-opacity duration-150 ease-[var(--ease-out)] focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${
                              isSelected
                                ? "ring-[1.5px] ring-[#181d25]"
                                : "opacity-78 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100"
                            }`}
                          >
                            {slotUrl ? (
                              <Image
                                src={slotUrl}
                                alt={`Slot ${slotIdx + 1}`}
                                width={220}
                                height={245}
                                unoptimized={
                                  slotUrl.startsWith("blob:") ||
                                  slotUrl.startsWith("/api/media/")
                                }
                                className="h-full w-full object-cover object-center"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center border border-dashed border-[#cbd5e1] text-[10px] font-medium text-[#8c95a4]">
                                Empty
                              </span>
                            )}
                            {isPending && (
                              <span className="absolute top-1 left-1 rounded-[2px] bg-[#f59e0b] px-1 py-0.5 font-mono text-[8.5px] leading-none font-bold text-white">
                                NEW
                              </span>
                            )}
                            <span className="absolute right-1 bottom-1 rounded-[2px] bg-[#141820]/70 px-1 py-0.5 font-mono text-[9.5px] leading-none font-semibold text-white">
                              {slotIdx === 0 ? "MAIN" : `#${slotIdx + 1}`}
                            </span>
                          </button>

                          {slotUrl && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveImageSlot(slotIdx);
                              }}
                              aria-label={`Remove photo slot ${slotIdx + 1}`}
                              title="Remove image"
                              className="absolute -top-1.5 -right-1.5 z-10 inline-flex size-5 cursor-pointer items-center justify-center rounded-full bg-[#141820] text-white opacity-100 shadow-sm transition-colors hover:bg-[#c83232] sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              <MdClose className="size-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Studio Preset Assigner for Active Slot */}
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-[3px] border border-[#e6eaf0] bg-[#f9fafc] px-3 py-2">
                    <span className="font-mono text-[11px] font-medium text-[#5c6574]">
                      Slot {activeSlotIndex + 1} Studio Source:
                    </span>
                    <div className="relative flex-1 sm:max-w-[215px]">
                      <select
                        aria-label="Assign studio photograph to selected slot"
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
                          const prevUrl = galleryImages[activeSlotIndex];
                          if (prevUrl && prevUrl.startsWith("/api/media/")) {
                            setRemovedR2Urls((prev) =>
                              prev.includes(prevUrl) ? prev : [...prev, prevUrl],
                            );
                          } else if (prevUrl && prevUrl.startsWith("blob:")) {
                            pendingUrlsRef.current.delete(prevUrl);
                            try {
                              URL.revokeObjectURL(prevUrl);
                            } catch {
                              // Ignore revoke errors
                            }
                            setPendingFilesByUrl((prev) => {
                              const next = { ...prev };
                              delete next[prevUrl];
                              return next;
                            });
                          }
                          setGalleryImages((prev) => {
                            const next: [string, string, string, string] = [
                              ...prev,
                            ];
                            next[activeSlotIndex] = chosen;
                            return next;
                          });
                          setHasUnsavedImages(true);
                        }}
                        className="h-8 w-full cursor-pointer appearance-none rounded-[2px] border border-[#dfe4ed] bg-surface pr-7 pl-2.5 text-[12px] font-medium text-[#141820] focus:border-primary focus:outline-none"
                      >
                        <option value="" disabled>
                          Custom / Existing Photo
                        </option>
                        {STUDIO_GALLERY_PRESETS.map((preset) => (
                          <option key={preset.src} value={preset.src}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                      <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-2 size-4 -translate-y-1/2 text-[#6e7785]" />
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: PDP Garment Info, Auto-Slug, Swatches, Sizes, SKU & Tags */}
                <div className="flex flex-col">
                  {/* Top Metadata Strip: Category + Badge + Visibility */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* Category */}
                    <div>
                      <label
                        htmlFor="pdp-category"
                        className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                      >
                        Category
                      </label>
                      <div className="relative mt-1">
                        <select
                          id="pdp-category"
                          value={category}
                          onChange={(e) =>
                            setCategory(e.target.value as ProductCategory)
                          }
                          className="h-9.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#dfe4ed] bg-surface pr-8 pl-3 text-[13px] font-medium text-[#181d25] focus:border-primary focus:outline-none"
                        >
                          {availableCategories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#6e7785]" />
                      </div>
                    </div>

                    {/* Catalog Badge */}
                    <div>
                      <label
                        htmlFor="pdp-badge"
                        className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                      >
                        Card / PDP Badge
                      </label>
                      <div className="relative mt-1">
                        <select
                          id="pdp-badge"
                          value={badge}
                          onChange={(e) =>
                            setBadge(e.target.value as CatalogBadgeOption)
                          }
                          className="h-9.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#dfe4ed] bg-surface pr-8 pl-3 text-[13px] font-medium text-[#181d25] focus:border-primary focus:outline-none"
                        >
                          <option value="None">No Badge</option>
                          <option value="Hot">Hot</option>
                          <option value="Sale">Sale</option>
                        </select>
                        <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#6e7785]" />
                      </div>
                    </div>

                    {/* Storefront Visibility */}
                    <div>
                      <label
                        htmlFor="pdp-visibility"
                        className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                      >
                        Visibility
                      </label>
                      <div className="relative mt-1">
                        <select
                          id="pdp-visibility"
                          value={visibility}
                          onChange={(e) =>
                            setVisibility(
                              e.target.value as ProductVisibilityMode,
                            )
                          }
                          className="h-9.5 w-full cursor-pointer appearance-none rounded-[3px] border border-[#dfe4ed] bg-surface pr-8 pl-3 text-[13px] font-medium text-[#181d25] focus:border-primary focus:outline-none"
                        >
                          <option value="Published">Published (Live)</option>
                          <option value="Schedule">Scheduled</option>
                          <option value="Hidden">Hidden (Draft)</option>
                        </select>
                        <MdKeyboardArrowDown className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-[#6e7785]" />
                      </div>
                    </div>
                  </div>

                  {visibility === "Schedule" && (
                    <div className="mt-3 flex items-center gap-3 rounded-[3px] border border-[#e6eaf0] bg-[#f8f9fb] px-3.5 py-2">
                      <label
                        htmlFor="pdp-schedule-date"
                        className="text-[12px] font-semibold text-[#2b313b]"
                      >
                        Scheduled Publish Date:
                      </label>
                      <input
                        id="pdp-schedule-date"
                        type="date"
                        value={publishDateText}
                        onChange={(e) => setPublishDateText(e.target.value)}
                        className="h-8 rounded-[2px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12px] text-[#181d25] focus:border-primary focus:outline-none"
                      />
                    </div>
                  )}

                  {/* Product Title (h1 scale matching PDP) */}
                  <div className="mt-4">
                    <label
                      htmlFor="pdp-title"
                      className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                    >
                      Product Title
                    </label>
                    <input
                      id="pdp-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Royal Cobalt Ceremonial Batakari"
                      className="mt-1 h-12 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 text-[20px] font-semibold tracking-[-0.02em] text-[#181d25] placeholder:text-[#9ba3b0] transition-colors focus:border-primary focus:outline-none sm:text-[23px]"
                    />
                  </div>

                  {/* AUTO-GENERATED URL SLUG BAR */}
                  <div className="mt-2.5 rounded-[3px] border border-[#e2e7f0] bg-[#f7f9fc] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#2b313b]">
                        <MdAutoAwesome className="size-3.5 text-primary" />
                        <span>Storefront URL Slug</span>
                        <span className="rounded-[2px] bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                          {isSlugManual ? "CUSTOM" : "AUTO"}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (isSlugManual) {
                            setIsSlugManual(false);
                            setManualSlugInput("");
                          } else {
                            setIsSlugManual(true);
                            setManualSlugInput(resolvedSlug);
                          }
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] font-semibold text-primary hover:underline"
                      >
                        <MdRefresh className="size-3.5" />
                        <span>
                          {isSlugManual
                            ? "Reset to Auto-Slug"
                            : "Customize Slug"}
                        </span>
                      </button>
                    </div>

                    {isSlugManual ? (
                      <div className="mt-2 flex items-center rounded-[2px] border border-[#cfd6e3] bg-surface px-2.5 py-1">
                        <span className="font-mono text-[12px] text-[#7a8394]">
                          /shop/
                        </span>
                        <input
                          type="text"
                          aria-label="Custom product slug"
                          value={manualSlugInput}
                          onChange={(e) => setManualSlugInput(e.target.value)}
                          className="w-full bg-transparent font-mono text-[12px] font-semibold text-[#181d25] focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-[12.5px] text-[#4a5260]">
                          /shop/
                          <strong className="font-semibold text-primary">
                            {resolvedSlug}
                          </strong>
                        </p>
                        {isEditMode &&
                          ownOriginalSlug &&
                          resolvedSlug !== ownOriginalSlug && (
                            <span className="font-mono text-[11px] text-[#7a8394]">
                              previous: /shop/{ownOriginalSlug}
                            </span>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Rating Strip Preview (matches PDP 4.8 stars row) */}
                  <div className="mt-3.5 flex items-center gap-2">
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }, (_, idx) => (
                        <MdStar
                          key={idx}
                          className="size-[15px] text-[#e38874]"
                        />
                      ))}
                    </div>
                    <span className="text-[12.5px] font-semibold text-[#181d25]">
                      4.8{" "}
                      <span className="font-normal text-muted-foreground">
                        (Storefront Verified Reviews Enabled)
                      </span>
                    </span>
                  </div>

                  {/* Active Price + Strikethrough Compare-At Price + Stock */}
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {/* Active Price */}
                    <div>
                      <label
                        htmlFor="pdp-price"
                        className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                      >
                        Active Price (£)
                      </label>
                      <div className="mt-1 flex h-10.5 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3 focus-within:border-primary">
                        <span className="mr-1 font-mono text-[14px] font-semibold text-[#5c6574]">
                          £
                        </span>
                        <input
                          id="pdp-price"
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={priceInput}
                          onChange={(e) => setPriceInput(e.target.value)}
                          className="w-full bg-transparent font-mono text-[16px] font-semibold text-[#181d25] tabular-nums focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Compare-At Strikethrough Price */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="pdp-compare-price"
                          className="text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                        >
                          Compare-At (£)
                        </label>
                        <button
                          type="button"
                          onClick={() => setAutoComparePrice((p) => !p)}
                          className="cursor-pointer font-mono text-[10.5px] font-semibold text-primary hover:underline"
                        >
                          {autoComparePrice ? "Auto 1.35×" : "Manual"}
                        </button>
                      </div>
                      <div className="mt-1 flex h-10.5 items-center rounded-[3px] border border-[#dfe4ed] bg-surface px-3 focus-within:border-primary">
                        <span className="mr-1 font-mono text-[14px] text-[#9ba3b0]">
                          £
                        </span>
                        <input
                          id="pdp-compare-price"
                          type="number"
                          step="0.01"
                          min="0"
                          disabled={autoComparePrice}
                          value={
                            autoComparePrice
                              ? effectiveCompareAt.toFixed(2)
                              : compareAtInput
                          }
                          onChange={(e) => setCompareAtInput(e.target.value)}
                          className="w-full bg-transparent font-mono text-[15px] text-[#7a8394] line-through tabular-nums focus:outline-none disabled:opacity-80"
                        />
                      </div>
                    </div>

                    {/* Stock Quantity + Live In-Stock Badge */}
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="pdp-stock"
                          className="text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                        >
                          Atelier Stock
                        </label>
                        {parsedStock > 0 && visibility !== "Hidden" ? (
                          <span className="rounded-[2px] border border-[#34a874]/45 bg-[#eefaf4] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[#218a5b]">
                            In Stock
                          </span>
                        ) : (
                          <span className="rounded-[2px] border border-[#e05252]/40 bg-[#fff5f5] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[#c83232]">
                            Out of Stock
                          </span>
                        )}
                      </div>
                      <input
                        id="pdp-stock"
                        type="number"
                        min="0"
                        value={stockInput}
                        onChange={(e) => setStockInput(e.target.value)}
                        className="mt-1 h-10.5 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3 font-mono text-[15px] font-semibold text-[#181d25] tabular-nums focus:border-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Short Garment Description (Lead Summary under Price) */}
                  <div className="mt-4">
                    <label
                      htmlFor="pdp-short-desc"
                      className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                    >
                      Short Garment Summary (Shown Under Price)
                    </label>
                    <textarea
                      id="pdp-short-desc"
                      rows={3}
                      value={shortDescription}
                      onChange={(e) => setShortDescription(e.target.value)}
                      placeholder="Concise 2-sentence overview of the hand-loomed cloth, dye batch, and silhouette..."
                      className="mt-1 w-full rounded-[3px] border border-[#dfe4ed] bg-surface p-3 text-[13.5px] leading-[1.6] text-[#4a5260] focus:border-primary focus:outline-none"
                    />
                  </div>

                  {/* Color Swatches Builder (matches PDP Color : ...) */}
                  <div className="mt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] text-muted-foreground">
                        <span className="font-semibold text-[#181d25]">
                          Color Swatches
                        </span>{" "}
                        :{" "}
                        <span className="text-[#4a5260]">
                          {selectedColors.map((c) => c.name).join(", ")}
                        </span>
                      </p>

                      <button
                        type="button"
                        onClick={() => setShowCustomColorForm((p) => !p)}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                      >
                        <MdAdd className="size-3.5" />
                        <span>Add Custom Swatch</span>
                      </button>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                      {[
                        ...DETAIL_COLOR_OPTIONS,
                        ...selectedColors.filter(
                          (c) =>
                            !DETAIL_COLOR_OPTIONS.some(
                              (preset) =>
                                preset.name.toLowerCase() ===
                                c.name.toLowerCase(),
                            ),
                        ),
                      ].map((color) => {
                        const isChecked = selectedColors.some(
                          (c) =>
                            c.name.toLowerCase() === color.name.toLowerCase(),
                        );
                        return (
                          <button
                            key={color.name}
                            type="button"
                            onClick={() => toggleColorOption(color)}
                            aria-pressed={isChecked}
                            className={`inline-flex h-8 cursor-pointer items-center gap-2 rounded-[3px] border px-2.5 text-[12px] font-medium transition-colors ${
                              isChecked
                                ? "border-[#181d25] bg-[#181d25]/[0.04] font-semibold text-[#181d25]"
                                : "border-[#dfe4ed] bg-surface text-[#6e7785] opacity-75 hover:opacity-100"
                            }`}
                          >
                            <span
                              style={{ backgroundColor: color.hex }}
                              className={`size-3.5 rounded-full ${
                                color.border ? "border border-[#cfd5e0]" : ""
                              }`}
                            />
                            <span>{color.name}</span>
                          </button>
                        );
                      })}
                    </div>

                    {showCustomColorForm && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-[3px] border border-[#e2e7f0] bg-[#f8f9fb] p-2.5">
                        <input
                          type="color"
                          aria-label="Custom swatch color"
                          value={customColorHex}
                          onChange={(e) => setCustomColorHex(e.target.value)}
                          className="size-8 cursor-pointer rounded-[2px] border border-[#dfe4ed] bg-surface p-0.5"
                        />
                        <input
                          type="text"
                          value={customColorName}
                          onChange={(e) => setCustomColorName(e.target.value)}
                          placeholder="Swatch name (e.g. Savannah Ochre)"
                          className="h-8 flex-1 rounded-[2px] border border-[#dfe4ed] bg-surface px-2.5 text-[12.5px] text-[#181d25] focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddCustomColor}
                          className="h-8 cursor-pointer rounded-[2px] bg-primary px-3 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Size Boxes Builder ("S, M, L, XL, XXL, XXXL" — identical to PDP) */}
                  <div className="mt-5">
                    <p className="text-[13px] text-muted-foreground">
                      <span className="font-semibold text-[#181d25]">
                        Available Sizes
                      </span>{" "}
                      :{" "}
                      <span className="font-mono text-[12px] text-[#4a5260]">
                        {selectedSizes.join(", ")}
                      </span>
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {DETAIL_SIZES.map((size) => {
                        const isSelected = selectedSizes.includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => toggleDetailSize(size)}
                            className={`inline-flex h-9 min-w-[50px] cursor-pointer items-center justify-center rounded-[3px] border px-3 font-mono text-[12px] font-medium transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] active:scale-95 ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-[#dfe4ed] bg-surface text-[#6e7785] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary [@media(hover:hover)_and_(pointer:fine)]:hover:text-primary"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* SKU & Tags Metadata Footer (matches PDP bottom metadata block) */}
                  <div className="mt-6 flex flex-col gap-3.5 border-t border-[#e7ebf1] pt-5">
                    {/* SKU Row */}
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-12 text-[13px] font-semibold text-[#181d25]">
                        SKU :
                      </span>
                      {isSkuManual ? (
                        <input
                          type="text"
                          aria-label="Custom SKU"
                          value={manualSkuInput}
                          onChange={(e) => setManualSkuInput(e.target.value)}
                          className="h-8 w-48 rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12.5px] font-semibold text-[#181d25] uppercase focus:border-primary focus:outline-none"
                        />
                      ) : (
                        <code className="rounded-[2px] bg-[#f3f5f9] px-2.5 py-1 font-mono text-[12.5px] font-semibold text-[#2b313b]">
                          {resolvedSku}
                        </code>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (isSkuManual) {
                            setIsSkuManual(false);
                            setManualSkuInput("");
                          } else {
                            setIsSkuManual(true);
                            setManualSkuInput(resolvedSku);
                          }
                        }}
                        className="cursor-pointer font-mono text-[11px] font-semibold text-primary hover:underline"
                      >
                        {isSkuManual ? "Auto SKU" : "Edit SKU"}
                      </button>
                    </div>

                    {/* Tags Row */}
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-[13px] font-semibold text-[#181d25]">
                          Tags :
                        </span>
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1 rounded-[2px] border border-[#dfe4ed] bg-[#f7f9fc] px-2 py-0.5 text-[12px] font-medium text-[#343b46]"
                          >
                            <span>{tag}</span>
                            <button
                              type="button"
                              aria-label={`Remove ${tag} tag`}
                              onClick={() =>
                                setTags((prev) =>
                                  prev.filter((item) => item !== tag),
                                )
                              }
                              className="cursor-pointer text-[#8b94a3] hover:text-[#c83232]"
                            >
                              <MdClose className="size-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>

                      <div className="flex max-w-sm items-center gap-2">
                        <input
                          type="text"
                          value={newTagInput}
                          onChange={(e) => setNewTagInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddTag();
                            }
                          }}
                          placeholder="Add PDP tag (e.g. Ceremonial)"
                          className="h-8 flex-1 rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 text-[12.5px] text-[#181d25] focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddTag}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[3px] border border-[#dfe4ed] bg-[#f4f6f9] px-3 text-[12px] font-semibold text-[#2b313b] hover:border-primary hover:text-primary"
                        >
                          <MdAdd className="size-3.5" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ==============================================================
                SECTION 2: LOWER PDP TABS BUILDER
                (Description | Additional Information + BEYOND COMPARE)
               ============================================================== */}
            <section
              aria-label="Product specification tabs builder"
              className="rounded-[4px] border border-[#e6eaf0] bg-surface px-5 pt-6 pb-8 sm:px-8"
            >
              {/* Centered PDP Tab Bar */}
              <div
                role="tablist"
                aria-label="Product details authoring tabs"
                className="flex flex-wrap items-center justify-center gap-8 border-b border-[#e5e9f0] sm:gap-14"
              >
                {(["Description", "Additional Information"] as const).map(
                  (tab) => {
                    const isActive = lowerTab === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setLowerTab(tab)}
                        className={`relative cursor-pointer pb-3.5 text-[15px] transition-colors duration-150 ease-[var(--ease-out)] focus-visible:text-primary focus-visible:outline-none sm:text-[16.5px] ${
                          isActive
                            ? "font-semibold text-[#181d25] after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-primary"
                            : "font-medium text-[#8c95a4] [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground"
                        }`}
                      >
                        {tab}
                      </button>
                    );
                  },
                )}
              </div>

              {/* TAB 1: DESCRIPTION BUILDER (Serif Headline + TipTap + 4 Craft Highlights) */}
              {lowerTab === "Description" && (
                <div className="mx-auto max-w-3xl pt-7">
                  <div>
                    <label
                      htmlFor="pdp-desc-headline"
                      className="block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase"
                    >
                      Editorial Serif Headline
                    </label>
                    <input
                      id="pdp-desc-headline"
                      type="text"
                      value={descriptionHeadline}
                      onChange={(e) => setDescriptionHeadline(e.target.value)}
                      className="mt-1.5 h-12 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-3.5 font-serif text-[22px] tracking-[-0.015em] text-[#181d25] focus:border-primary focus:outline-none sm:text-[25px]"
                    />
                  </div>

                  <div className="mt-5">
                    <span className="mb-1.5 block text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase">
                      Garment Story &amp; Handloom Narrative
                    </span>
                    <DescriptionRichEditor
                      value={descriptionHtml}
                      resetSeed={editorResetSeed}
                      onChange={(html) => {
                        setDescriptionHtml(html);
                      }}
                    />
                  </div>

                  {/* 4 Monospace Craft Highlights (2x2 Grid matching PDP) */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold tracking-[0.03em] text-[#4a5260] uppercase">
                        Monospace Craft Highlights (2&times;2 Grid Below Story)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCraftHighlights((prev) => [
                            ...prev,
                            "Hand-loomed in Northern Ghana",
                          ])
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-semibold text-primary hover:underline"
                      >
                        <MdAdd className="size-3.5" />
                        <span>Add Highlight</span>
                      </button>
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {craftHighlights.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 rounded-[3px] border border-[#dfe4ed] bg-[#f9fafc] px-2.5 py-1.5"
                        >
                          <span className="font-mono text-[13px] text-primary">
                            &bull;
                          </span>
                          <input
                            type="text"
                            aria-label={`Craft highlight ${idx + 1}`}
                            value={item}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCraftHighlights((prev) =>
                                prev.map((b, i) => (i === idx ? val : b)),
                              );
                            }}
                            className="w-full bg-transparent font-mono text-[12px] text-[#2b313b] focus:outline-none"
                          />
                          {craftHighlights.length > 1 && (
                            <button
                              type="button"
                              aria-label="Remove highlight"
                              onClick={() =>
                                setCraftHighlights((prev) =>
                                  prev.filter((_, i) => i !== idx),
                                )
                              }
                              className="cursor-pointer text-[#9ba3b0] hover:text-[#c83232]"
                            >
                              <MdClose className="size-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ADDITIONAL INFORMATION BUILDER (DETAILS / SIZE & FIT / CARE + BEYOND COMPARE) */}
              {lowerTab === "Additional Information" && (
                <div className="grid grid-cols-1 gap-9 pt-8 lg:grid-cols-[1fr_1.06fr] lg:gap-0">
                  {/* Left Column: DETAILS | SIZE & FIT | CARE Bullet Lists */}
                  <div className="flex flex-col lg:pr-10">
                    <div
                      role="tablist"
                      aria-label="Specification categories"
                      className="flex flex-wrap items-center gap-5"
                    >
                      {(["DETAILS", "SIZE & FIT", "CARE"] as const).map(
                        (sub) => {
                          const isCurrent = specSubTab === sub;
                          return (
                            <button
                              key={sub}
                              type="button"
                              role="tab"
                              aria-selected={isCurrent}
                              onClick={() => setSpecSubTab(sub)}
                              className={`cursor-pointer text-[11.5px] tracking-[0.12em] uppercase transition-colors ${
                                isCurrent
                                  ? "font-semibold text-[#181d25] underline decoration-primary decoration-2 underline-offset-6"
                                  : "font-medium text-[#9ba3b0] hover:text-[#181d25]"
                              }`}
                            >
                              {sub} (
                              {
                                (sub === "DETAILS"
                                  ? detailsBullets
                                  : sub === "SIZE & FIT"
                                    ? sizeAndFitBullets
                                    : careBullets
                                ).length
                              }
                              )
                            </button>
                          );
                        },
                      )}
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                      {activeBullets.map((bullet, bIdx) => (
                        <div
                          key={bIdx}
                          className="flex items-start gap-2.5 rounded-[3px] border border-[#e6eaf0] bg-[#fafbfd] px-3 py-2"
                        >
                          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#181d25]" />
                          <textarea
                            rows={bullet.length > 85 ? 2 : 1}
                            aria-label={`${specSubTab} specification bullet ${bIdx + 1}`}
                            value={bullet}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              updateActiveBullets((prev) =>
                                prev.map((item, i) =>
                                  i === bIdx ? nextVal : item,
                                ),
                              );
                            }}
                            className="w-full resize-none bg-transparent text-[12.5px] leading-[1.55] text-[#2b313b] focus:outline-none"
                          />
                          {activeBullets.length > 1 && (
                            <button
                              type="button"
                              aria-label="Delete specification bullet"
                              onClick={() =>
                                updateActiveBullets((prev) =>
                                  prev.filter((_, i) => i !== bIdx),
                                )
                              }
                              className="mt-0.5 cursor-pointer text-[#9ba3b0] hover:text-[#c83232]"
                            >
                              <MdClose className="size-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <input
                        type="text"
                        value={newBulletInput}
                        onChange={(e) => setNewBulletInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            const clean = newBulletInput.trim();
                            if (!clean) return;
                            updateActiveBullets((prev) => [...prev, clean]);
                            setNewBulletInput("");
                          }
                        }}
                        placeholder={`Add new ${specSubTab} bullet...`}
                        className="h-9 flex-1 rounded-[3px] border border-[#dfe4ed] bg-surface px-3 text-[12.5px] text-[#181d25] focus:border-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = newBulletInput.trim();
                          if (!clean) return;
                          updateActiveBullets((prev) => [...prev, clean]);
                          setNewBulletInput("");
                        }}
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[3px] bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground hover:bg-[#054aa3]"
                      >
                        <MdAdd className="size-4" />
                        <span>Add Bullet</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Column: BEYOND COMPARE Matrix Configuration & Live Preview */}
                  <div className="border-t border-[#dfe4ec] pt-8 lg:border-t-0 lg:border-l lg:border-[#dfe4ec] lg:pt-0 lg:pl-10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[11.5px] font-semibold tracking-[0.12em] text-[#181d25] uppercase">
                        BEYOND COMPARE MATRIX
                      </h3>

                      <button
                        type="button"
                        onClick={() => {
                          if (autoBeyondCompare) {
                            setBoutiquePriceInput(
                              String(beyondCompareValues.boutiquePrice),
                            );
                            setImportPriceInput(
                              String(beyondCompareValues.importPrice),
                            );
                            setCouturePriceInput(
                              String(beyondCompareValues.couturePrice),
                            );
                          }
                          setAutoBeyondCompare((prev) => !prev);
                        }}
                        className="cursor-pointer font-mono text-[11px] font-semibold text-primary hover:underline"
                      >
                        {autoBeyondCompare
                          ? "Auto-Calculated Markups (Customize)"
                          : "Reset to Auto Markups"}
                      </button>
                    </div>

                    {/* Competitor Price & Policy Controls */}
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="bc-boutique"
                          className="block text-[11px] font-semibold text-[#4a5260] uppercase"
                        >
                          Heritage Boutique (£)
                        </label>
                        <input
                          id="bc-boutique"
                          type="number"
                          min="1"
                          disabled={autoBeyondCompare}
                          value={
                            autoBeyondCompare
                              ? beyondCompareValues.boutiquePrice
                              : boutiquePriceInput
                          }
                          onChange={(e) =>
                            setBoutiquePriceInput(e.target.value)
                          }
                          className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12.5px] font-semibold text-[#181d25] focus:border-primary focus:outline-none disabled:bg-[#f6f8fb]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="bc-import"
                          className="block text-[11px] font-semibold text-[#4a5260] uppercase"
                        >
                          Atelier Import (£)
                        </label>
                        <input
                          id="bc-import"
                          type="number"
                          min="1"
                          disabled={autoBeyondCompare}
                          value={
                            autoBeyondCompare
                              ? beyondCompareValues.importPrice
                              : importPriceInput
                          }
                          onChange={(e) => setImportPriceInput(e.target.value)}
                          className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12.5px] font-semibold text-[#181d25] focus:border-primary focus:outline-none disabled:bg-[#f6f8fb]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="bc-couture"
                          className="block text-[11px] font-semibold text-[#4a5260] uppercase"
                        >
                          Couture House (£)
                        </label>
                        <input
                          id="bc-couture"
                          type="number"
                          min="1"
                          disabled={autoBeyondCompare}
                          value={
                            autoBeyondCompare
                              ? beyondCompareValues.couturePrice
                              : couturePriceInput
                          }
                          onChange={(e) => setCouturePriceInput(e.target.value)}
                          className="mt-1 h-9 w-full rounded-[3px] border border-[#dfe4ed] bg-surface px-2.5 font-mono text-[12.5px] font-semibold text-[#181d25] focus:border-primary focus:outline-none disabled:bg-[#f6f8fb]"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-[#e6eaf0] bg-[#f8f9fb] px-3.5 py-2.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-[#181d25]">
                        <input
                          type="checkbox"
                          checked={freeShipping}
                          onChange={(e) => setFreeShipping(e.target.checked)}
                          className="size-4 accent-primary"
                        />
                        <span>Free Delivery Included</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="bc-returns"
                          className="text-[12px] font-medium text-[#4a5260]"
                        >
                          Free Returns Window:
                        </label>
                        <input
                          id="bc-returns"
                          type="number"
                          min="0"
                          value={returnWindowDaysInput}
                          onChange={(e) =>
                            setReturnWindowDaysInput(e.target.value)
                          }
                          className="h-7.5 w-18 rounded-[2px] border border-[#dfe4ed] bg-surface px-2 font-mono text-[12px] font-semibold text-[#181d25] focus:border-primary focus:outline-none"
                        />
                        <span className="font-mono text-[11.5px] text-[#5c6574]">
                          days
                        </span>
                      </div>
                    </div>

                    {/* Live 5-Column BEYOND COMPARE Table Preview */}
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full min-w-[430px] border-collapse text-center text-[11.5px]">
                        <thead>
                          <tr className="border-b border-[#dfe4ec]">
                            <th className="w-[25%] pb-3 text-left" />
                            <th className="rounded-t-[3px] bg-primary/[0.06] px-2 py-3 text-[10px] font-bold tracking-[0.07em] text-primary uppercase">
                              D SMOCKS
                            </th>
                            <th className="px-2 py-3 text-[10px] font-semibold tracking-[0.06em] text-[#2b313b] uppercase">
                              BOUTIQUE
                            </th>
                            <th className="px-2 py-3 text-[10px] font-semibold tracking-[0.06em] text-[#2b313b] uppercase">
                              IMPORT
                            </th>
                            <th className="px-2 py-3 text-[10px] font-semibold tracking-[0.06em] text-[#2b313b] uppercase">
                              COUTURE
                            </th>
                          </tr>
                        </thead>
                        <tbody className="text-[#2b313b]">
                          <tr className="border-b border-[#dfe4ec]">
                            <th
                              scope="row"
                              className="py-3.5 pr-2 text-left text-[10px] font-semibold tracking-[0.06em] text-[#181d25] uppercase"
                            >
                              PRICE
                            </th>
                            <td className="bg-primary/[0.06] px-2 py-3.5 font-mono font-semibold text-[#181d25] tabular-nums">
                              £{(parsedPrice || 0).toFixed(2)}
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              £{beyondCompareValues.boutiquePrice.toFixed(2)}
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              £{beyondCompareValues.importPrice.toFixed(2)}
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              £{beyondCompareValues.couturePrice.toFixed(2)}
                            </td>
                          </tr>
                          <tr className="border-b border-[#dfe4ec]">
                            <th
                              scope="row"
                              className="py-3.5 pr-2 text-left text-[10px] font-semibold tracking-[0.06em] text-[#181d25] uppercase"
                            >
                              SAVINGS (%)
                            </th>
                            <td className="bg-primary/[0.06] px-2 py-3.5">
                              <span className="mx-auto block size-3 rounded-full bg-primary" />
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              {boutiqueSavings}%
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              {importSavings}%
                            </td>
                            <td className="px-2 py-3.5 font-mono tabular-nums">
                              {coutureSavings}%
                            </td>
                          </tr>
                          <tr>
                            <th
                              scope="row"
                              className="py-3.5 pr-2 text-left text-[10px] font-semibold tracking-[0.06em] text-[#181d25] uppercase"
                            >
                              FREE RETURNS
                            </th>
                            <td className="rounded-b-[3px] bg-primary/[0.06] px-2 py-3.5 font-mono font-semibold text-[#181d25]">
                              {beyondCompareValues.returnWindowDays} days
                            </td>
                            <td className="px-2 py-3.5 font-mono">30 days</td>
                            <td className="px-2 py-3.5 font-mono">15 days</td>
                            <td className="px-2 py-3.5 font-mono">14 days</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </form>
    </AdminShell>
  );
}
