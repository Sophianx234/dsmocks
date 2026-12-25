import {
  DEFAULT_CARE_BULLETS,
  DEFAULT_CRAFT_HIGHLIGHTS,
  DEFAULT_DESCRIPTION_HEADLINE,
  DEFAULT_DETAILS_BULLETS,
  DETAIL_COLOR_OPTIONS,
  getDefaultSizeAndFitBullets,
  getProductGallery,
} from "@/data/product-details";
import {
  CATALOG_PRODUCTS,
  getProductHrefSlug,
  type DetailSizeCode,
  type ProductCategory,
  type ProductDetailColorOption,
  type ProductItem,
  type StandardSize,
} from "@/data/products";
import { ensureUniqueProductSlug, generateProductSlug } from "@/lib/slug";

export type AdminProductStatus = "Active" | "Non Active";

export type ProductsReportPeriod = "Weekly" | "Monthly" | "Quarterly" | "Yearly";

export interface AdminProductRow {
  uid: string;
  productId: string;
  slug: string;
  storefrontId: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  sizes: readonly StandardSize[];
  status: AdminProductStatus;
  image: string;
  updatedAt: string;
  pdpProduct?: ProductItem;
}

export interface ProductKpiSnapshot {
  revenue: string;
  revenueTrend: string;
  revenuePositive: boolean;
  customers: string;
  customersTrend: string;
  customersPositive: boolean;
  transactions: string;
  transactionsTrend: string;
  transactionsPositive: boolean;
  baseProductTotal: number;
  productsTrend: string;
  productsPositive: boolean;
  comparisonLabel: string;
}

export const PRODUCTS_KPI_BY_PERIOD: Record<
  ProductsReportPeriod,
  ProductKpiSnapshot
> = {
  Weekly: {
    revenue: "£184,920",
    revenueTrend: "2.4%",
    revenuePositive: true,
    customers: "18,640",
    customersTrend: "3.8%",
    customersPositive: true,
    transactions: "196",
    transactionsTrend: "1.9%",
    transactionsPositive: false,
    baseProductTotal: 841,
    productsTrend: "5.1%",
    productsPositive: true,
    comparisonLabel: "From last week",
  },
  Monthly: {
    revenue: "£734,241",
    revenueTrend: "3.1%",
    revenuePositive: true,
    customers: "734,241",
    customersTrend: "5.1%",
    customersPositive: true,
    transactions: "734",
    transactionsTrend: "5.1%",
    transactionsPositive: false,
    baseProductTotal: 841,
    productsTrend: "5.1%",
    productsPositive: true,
    comparisonLabel: "From last week",
  },
  Quarterly: {
    revenue: "£2,148,600",
    revenueTrend: "8.4%",
    revenuePositive: true,
    customers: "1,942,110",
    customersTrend: "9.6%",
    customersPositive: true,
    transactions: "2,284",
    transactionsTrend: "4.2%",
    transactionsPositive: true,
    baseProductTotal: 841,
    productsTrend: "6.8%",
    productsPositive: true,
    comparisonLabel: "From last quarter",
  },
  Yearly: {
    revenue: "£8,412,950",
    revenueTrend: "16.2%",
    revenuePositive: true,
    customers: "6,820,400",
    customersTrend: "14.5%",
    customersPositive: true,
    transactions: "9,140",
    transactionsTrend: "11.3%",
    transactionsPositive: true,
    baseProductTotal: 841,
    productsTrend: "12.4%",
    productsPositive: true,
    comparisonLabel: "From last year",
  },
};

const PAGE_ONE_CURATED: readonly Omit<AdminProductRow, "uid" | "slug">[] = [
  {
    productId: "PDT-10022026-001",
    storefrontId: "p-3",
    name: "Midnight Woven Batakari",
    category: "Men's Smocks",
    price: 95.66,
    stock: 38,
    sizes: ["M", "L", "XL", "XXL"],
    status: "Active",
    image: "/imgs/products/p-3.jpg",
    updatedAt: "Dec 20, 2026",
  },
  {
    productId: "PDT-10022026-002",
    storefrontId: "p-6",
    name: "Ochre Cropped Loom Jacket",
    category: "Women's Atelier",
    price: 47.44,
    stock: 0,
    sizes: ["S", "M", "L", "XL"],
    status: "Non Active",
    image: "/imgs/products/p-6.jpg",
    updatedAt: "Dec 19, 2026",
  },
  {
    productId: "PDT-10022026-003",
    storefrontId: "p-10",
    name: "Cropped Indigo Jumpsuit",
    category: "Women's Atelier",
    price: 48.44,
    stock: 24,
    sizes: ["S", "M", "L"],
    status: "Active",
    image: "/imgs/products/p-10.jpg",
    updatedAt: "Dec 19, 2026",
  },
  {
    productId: "PDT-10022026-004",
    storefrontId: "p-9",
    name: "Indigo Woven Block Loafer",
    category: "Footwear",
    price: 35.44,
    stock: 4,
    sizes: ["M", "L", "XL"],
    status: "Non Active",
    image: "/imgs/products/p-9.jpg",
    updatedAt: "Dec 18, 2026",
  },
  {
    productId: "PDT-10022026-005",
    storefrontId: "p-2",
    name: "Embroidered Ecru Smock",
    category: "Women's Atelier",
    price: 29.44,
    stock: 42,
    sizes: ["S", "M", "L", "XL"],
    status: "Active",
    image: "/imgs/products/p-2.jpg",
    updatedAt: "Dec 18, 2026",
  },
  {
    productId: "PDT-10022026-006",
    storefrontId: "p-14",
    name: "Stripe Textured Fugu Tee",
    category: "Men's Smocks",
    price: 32.44,
    stock: 54,
    sizes: ["S", "M", "L", "XL", "XXL"],
    status: "Active",
    image: "/imgs/products/p-14.jpg",
    updatedAt: "Dec 17, 2026",
  },
];

const ATELIER_EDITIONS = [
  "",
  " — Tamale Loom",
  " — Bolga Reserve",
  " — Ceremonial Weave",
] as const;

function buildInitialAdminProducts(): AdminProductRow[] {
  const seenSlugs = new Set<string>();
  const rows: AdminProductRow[] = PAGE_ONE_CURATED.map((item, idx) => {
    const baseMatch = CATALOG_PRODUCTS.find((c) => c.id === item.storefrontId);
    const slug = baseMatch
      ? getProductHrefSlug(baseMatch)
      : ensureUniqueProductSlug(item.name, seenSlugs);
    seenSlugs.add(slug);
    return {
      ...item,
      uid: `adm-prod-${idx + 1}`,
      slug,
    };
  });

  let serial = 7;
  for (let pass = 0; pass < ATELIER_EDITIONS.length && serial <= 60; pass++) {
    const suffix = ATELIER_EDITIONS[pass];
    for (const base of CATALOG_PRODUCTS) {
      if (serial > 60) break;
      // Skip duplicating the exact 6 items on pass 0 so top 19 cover the full catalog first
      if (
        pass === 0 &&
        PAGE_ONE_CURATED.some((curated) => curated.storefrontId === base.id)
      ) {
        continue;
      }

      const padded = String(serial).padStart(3, "0");
      const isNonActive = serial % 5 === 0;
      const priceOffset = pass * 6.5;
      const fullName = `${base.title}${suffix}`;
      const slug =
        pass === 0
          ? getProductHrefSlug(base)
          : ensureUniqueProductSlug(fullName, seenSlugs);
      seenSlugs.add(slug);

      rows.push({
        uid: `adm-prod-${serial}`,
        productId: `PDT-10022026-${padded}`,
        slug,
        storefrontId: base.id,
        name: fullName,
        category: base.category,
        price: Number((base.numericPrice + priceOffset).toFixed(2)),
        stock: isNonActive ? 0 : 12 + ((serial * 7) % 48),
        sizes: base.sizes,
        status: isNonActive ? "Non Active" : "Active",
        image: base.image,
        updatedAt: `Dec ${Math.max(1, 20 - (serial % 16))}, 2026`,
      });

      serial += 1;
    }
  }

  return rows;
}

export function getAllKnownProductSlugs(): string[] {
  const custom = loadCustomAdminProducts();
  return [
    ...CATALOG_PRODUCTS.map((p) => generateProductSlug(p.title)),
    ...INITIAL_ADMIN_PRODUCTS.map((p) => p.slug),
    ...custom.map((p) => p.slug || generateProductSlug(p.name)),
  ];
}

export const INITIAL_ADMIN_PRODUCTS: readonly AdminProductRow[] =
  buildInitialAdminProducts();

const CUSTOM_PRODUCTS_STORAGE_KEY = "dsmocks_admin_custom_products_v1";
const EMPTY_CUSTOM_PRODUCTS: readonly AdminProductRow[] = [];
let cachedRawJson: string | null = null;
let cachedParsedList: readonly AdminProductRow[] = EMPTY_CUSTOM_PRODUCTS;
const listeners = new Set<() => void>();

export function subscribeCustomAdminProducts(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function getCustomAdminProductsServerSnapshot(): readonly AdminProductRow[] {
  return EMPTY_CUSTOM_PRODUCTS;
}

export function loadCustomAdminProducts(): readonly AdminProductRow[] {
  if (typeof window === "undefined") return EMPTY_CUSTOM_PRODUCTS;
  try {
    const raw = window.localStorage.getItem(CUSTOM_PRODUCTS_STORAGE_KEY);
    if (raw === cachedRawJson) return cachedParsedList;
    cachedRawJson = raw;
    if (!raw) {
      cachedParsedList = EMPTY_CUSTOM_PRODUCTS;
      return cachedParsedList;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedParsedList = Array.isArray(parsed)
      ? (parsed as AdminProductRow[])
      : EMPTY_CUSTOM_PRODUCTS;
    return cachedParsedList;
  } catch {
    return EMPTY_CUSTOM_PRODUCTS;
  }
}

export function prependCustomAdminProduct(newItem: AdminProductRow): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadCustomAdminProducts();
    const updated = [newItem, ...existing];
    const nextRaw = JSON.stringify(updated);
    window.localStorage.setItem(CUSTOM_PRODUCTS_STORAGE_KEY, nextRaw);
    cachedRawJson = nextRaw;
    cachedParsedList = updated;
    listeners.forEach((fn) => fn());
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Upserts an edited product into local persistence so editing either a newly
 * created product OR one of the 60 initial catalog rows updates it cleanly in-place.
 */
export function upsertEditedAdminProduct(
  updatedItem: AdminProductRow,
  originalUid?: string,
  originalSlug?: string,
): void {
  if (typeof window === "undefined") return;
  try {
    const existing = [...loadCustomAdminProducts()];
    const matchIdx = existing.findIndex(
      (item) =>
        item.uid === updatedItem.uid ||
        (originalUid && item.uid === originalUid) ||
        (originalSlug &&
          item.slug.toLowerCase() === originalSlug.toLowerCase()),
    );

    if (matchIdx >= 0) {
      existing[matchIdx] = updatedItem;
    } else {
      existing.unshift(updatedItem);
    }

    const nextRaw = JSON.stringify(existing);
    window.localStorage.setItem(CUSTOM_PRODUCTS_STORAGE_KEY, nextRaw);
    cachedRawJson = nextRaw;
    cachedParsedList = existing;
    listeners.forEach((fn) => fn());
  } catch {
    // Ignore storage quota errors cleanly
  }
}

/**
 * Builds a complete, pre-populated ProductItem (including 4-photo gallery,
 * swatches, sizes, rich description HTML, specification bullets, and Beyond Compare)
 * for any AdminProductRow so the Edit Product Studio opens 100% populated.
 */
export function buildPrepopulatedPdpItemFromAdminRow(
  row: AdminProductRow,
): ProductItem {
  if (row.pdpProduct) {
    return {
      ...row.pdpProduct,
      id: row.uid,
      slug: row.slug,
      sku: row.productId,
      title: row.name,
      category: row.category,
      numericPrice: row.price,
      price: `£${row.price.toFixed(2)}`,
      stock: row.stock,
      image: row.image,
    };
  }

  const baseCatalogMatch =
    CATALOG_PRODUCTS.find((item) => item.id === row.storefrontId) ??
    CATALOG_PRODUCTS.find(
      (item) =>
        getProductHrefSlug(item).toLowerCase() === row.slug.toLowerCase(),
    ) ??
    CATALOG_PRODUCTS[0];

  const tempBaseForGallery: ProductItem = {
    ...baseCatalogMatch,
    id: row.storefrontId || row.uid,
    title: row.name,
    category: row.category,
    image: row.image,
    numericPrice: row.price,
    price: `£${row.price.toFixed(2)}`,
  };

  const galleryList = getProductGallery(tempBaseForGallery);
  while (galleryList.length < 4) {
    galleryList.push(row.image);
  }

  const mappedColors: ProductDetailColorOption[] = [];
  for (const cName of baseCatalogMatch.colors) {
    const found = DETAIL_COLOR_OPTIONS.find(
      (opt) => opt.name.toLowerCase() === cName.toLowerCase(),
    );
    if (found) {
      mappedColors.push(found);
    } else if (cName === "Ochre & Gold") {
      mappedColors.push({ name: "Ochre & Gold", hex: "#C88A2E" });
    } else if (cName === "Charcoal") {
      mappedColors.push({ name: "Charcoal", hex: "#2B3038" });
    }
  }
  const finalColors =
    mappedColors.length > 0
      ? mappedColors
      : [DETAIL_COLOR_OPTIONS[0], DETAIL_COLOR_OPTIONS[1]];

  const detailSizes: DetailSizeCode[] =
    row.sizes.length > 0 ? [...row.sizes] : ["M", "L", "XL"];

  const shortDesc = baseCatalogMatch.description;
  const generatedHtml = `<p>${shortDesc} Each ${row.name.toLowerCase()} begins as hand-spun cotton yarns dyed in small indigo, ochre, and natural ecru batches before being woven into narrow four-inch cloth strips known as <em>fugu</em>.</p><p>Master tailors join the strips edge to edge with reinforced whip seams and finish the neckline with hand-worked geometric embroidery. Because the cotton is dense yet open-spun, air circulates naturally in warm weather while offering substantial structure in cooler evenings.</p>`;

  const tags = [
    row.category.replace("'s", ""),
    ...finalColors.map((c) => c.name),
    "Handwoven",
    "Heritage",
  ];

  return {
    id: row.uid,
    slug: row.slug,
    sku: row.productId,
    title: row.name,
    image: row.image,
    gallery: galleryList.slice(0, 4),
    badge: baseCatalogMatch.badge,
    rating: baseCatalogMatch.rating,
    reviewScore: 4.8,
    reviewCount: 245,
    price: `£${row.price.toFixed(2)}`,
    numericPrice: row.price,
    originalPrice: `£${(row.price * 1.35).toFixed(2)}`,
    swatches: finalColors.map((c) => ({ name: c.name, hex: c.hex })),
    detailColors: finalColors,
    detailSizes,
    tags,
    stock: row.stock,
    tabs: baseCatalogMatch.tabs,
    category: row.category,
    sizes: row.sizes,
    colors: baseCatalogMatch.colors,
    description: shortDesc,
    descriptionHeadline: DEFAULT_DESCRIPTION_HEADLINE,
    descriptionHtml: generatedHtml,
    craftHighlights: [...DEFAULT_CRAFT_HIGHLIGHTS],
    detailsBullets: [...DEFAULT_DETAILS_BULLETS],
    sizeAndFitBullets: getDefaultSizeAndFitBullets(
      row.category,
      detailSizes,
      finalColors.map((c) => c.name),
      row.productId,
    ),
    careBullets: [...DEFAULT_CARE_BULLETS],
    beyondCompare: {
      boutiquePrice: Math.round(row.price * 2.85),
      importPrice: Math.round(row.price * 5.6),
      couturePrice: Math.round(row.price * 8.4),
      freeShipping: true,
      returnWindowDays: 365,
    },
    popularity: baseCatalogMatch.popularity,
    arrivalOrder: baseCatalogMatch.arrivalOrder,
  };
}

/**
 * Resolves any admin product by `slug`, `uid`, `productId` (SKU), or `storefrontId`
 * for `/admin/products/[slug]/edit`.
 */
export function resolveAdminProductForEdit(slugOrUid: string): {
  row: AdminProductRow;
  pdp: ProductItem;
} | null {
  const normalized = decodeURIComponent(slugOrUid).trim().toLowerCase();
  if (!normalized) return null;

  const customList = loadCustomAdminProducts();
  const customMatch = customList.find(
    (item) =>
      item.slug.toLowerCase() === normalized ||
      item.uid.toLowerCase() === normalized ||
      item.productId.toLowerCase() === normalized,
  );
  if (customMatch) {
    return {
      row: customMatch,
      pdp: buildPrepopulatedPdpItemFromAdminRow(customMatch),
    };
  }

  const initialMatch = INITIAL_ADMIN_PRODUCTS.find(
    (item) =>
      item.slug.toLowerCase() === normalized ||
      item.uid.toLowerCase() === normalized ||
      item.productId.toLowerCase() === normalized ||
      item.storefrontId.toLowerCase() === normalized,
  );
  if (initialMatch) {
    return {
      row: initialMatch,
      pdp: buildPrepopulatedPdpItemFromAdminRow(initialMatch),
    };
  }

  return null;
}
