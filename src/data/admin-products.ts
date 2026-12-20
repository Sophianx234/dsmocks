import {
  CATALOG_PRODUCTS,
  type ProductCategory,
  type StandardSize,
} from "@/data/products";

export type AdminProductStatus = "Active" | "Non Active";

export type ProductsReportPeriod = "Weekly" | "Monthly" | "Quarterly" | "Yearly";

export interface AdminProductRow {
  uid: string;
  productId: string;
  storefrontId: string;
  name: string;
  category: ProductCategory;
  price: number;
  stock: number;
  sizes: readonly StandardSize[];
  status: AdminProductStatus;
  image: string;
  updatedAt: string;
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

const PAGE_ONE_CURATED: readonly Omit<AdminProductRow, "uid">[] = [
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
  const rows: AdminProductRow[] = PAGE_ONE_CURATED.map((item, idx) => ({
    ...item,
    uid: `adm-prod-${idx + 1}`,
  }));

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

      rows.push({
        uid: `adm-prod-${serial}`,
        productId: `PDT-10022026-${padded}`,
        storefrontId: base.id,
        name: `${base.title}${suffix}`,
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
