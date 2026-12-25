import { CATALOG_PRODUCTS, type StandardSize } from "@/data/products";

export type AdminOrderFulfillmentStatus =
  | "Order Placed"
  | "Picked"
  | "Packed"
  | "Delivered"
  | "Shipped"
  | "Processing"
  | "Returned";

export type OrderPaymentMethod =
  | "Paystack •• 4821"
  | "Visa 4444"
  | "Store Credit"
  | "MTN MoMo"
  | "Mastercard 8819";

export type OrdersTimeframe =
  | "Today"
  | "This Week"
  | "This Month"
  | "This Quarter";

export const ORDERS_TIMEFRAMES: readonly OrdersTimeframe[] = [
  "Today",
  "This Week",
  "This Month",
  "This Quarter",
];

export interface OrdersKpiSnapshot {
  revenueAmount: string;
  revenueDelta: string;
  revenuePositive: boolean;
  ordersCount: number;
  ordersDelta: string;
  ordersPositive: boolean;
  returnsCount: number;
  returnsDelta: string;
  returnsPositive: boolean;
  comparisonText: string;
}

export const ORDERS_KPI_BY_TIMEFRAME: Record<
  OrdersTimeframe,
  OrdersKpiSnapshot
> = {
  Today: {
    revenueAmount: "7,000",
    revenueDelta: "4.7%",
    revenuePositive: true,
    ordersCount: 360,
    ordersDelta: "4.7%",
    ordersPositive: false,
    returnsCount: 260,
    returnsDelta: "4.7%",
    returnsPositive: true,
    comparisonText: "from last week",
  },
  "This Week": {
    revenueAmount: "42,850",
    revenueDelta: "6.4%",
    revenuePositive: true,
    ordersCount: 1180,
    ordersDelta: "2.1%",
    ordersPositive: true,
    returnsCount: 84,
    returnsDelta: "1.8%",
    returnsPositive: true,
    comparisonText: "from prior week",
  },
  "This Month": {
    revenueAmount: "128,430",
    revenueDelta: "18.6%",
    revenuePositive: true,
    ordersCount: 3490,
    ordersDelta: "12.4%",
    ordersPositive: true,
    returnsCount: 192,
    returnsDelta: "3.2%",
    returnsPositive: true,
    comparisonText: "from last month",
  },
  "This Quarter": {
    revenueAmount: "342,880",
    revenueDelta: "22.4%",
    revenuePositive: true,
    ordersCount: 9640,
    ordersDelta: "16.2%",
    ordersPositive: true,
    returnsCount: 418,
    returnsDelta: "2.9%",
    returnsPositive: true,
    comparisonText: "from Q3 2026",
  },
};

export interface OrderLineItem {
  productId: string;
  title: string;
  image: string;
  size: StandardSize;
  quantity: number;
  unitPrice: number;
}

export interface OrderDeliveryPin {
  address: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
  lat: number;
  lng: number;
  landmarkNote: string;
}

export interface AdminOrderRecord {
  uid: string;
  orderId: string;
  collectionItem: string;
  buyer: string;
  buyerEmail: string;
  buyerPhone: string;
  buyerAvatar: string;
  date: string;
  placedAtTime: string;
  total: number;
  shippingFee: number;
  paymentMethod: OrderPaymentMethod;
  paystackReference?: string;
  paymentStatus?: string;
  paidAt?: string;
  status: AdminOrderFulfillmentStatus;
  deliveryPin: OrderDeliveryPin;
  items: readonly OrderLineItem[];
}

const VERIFIED_GEO_LOCATIONS: readonly OrderDeliveryPin[] = [
  {
    address: "14 Fourth Circular Road, Cantonments",
    city: "Accra",
    region: "Greater Accra",
    country: "Ghana",
    postalCode: "GL-045-8821",
    lat: 5.5784,
    lng: -0.1731,
    landmarkNote: "White gate opposite the embassy residence",
  },
  {
    address: "405 Kings Road, Chelsea",
    city: "London",
    region: "Greater London",
    country: "United Kingdom",
    postalCode: "SW10 0BB",
    lat: 51.4837,
    lng: -0.1764,
    landmarkNote: "Concierge desk at Ground Floor atrium",
  },
  {
    address: "28 Lagos Avenue, East Legon",
    city: "Accra",
    region: "Greater Accra",
    country: "Ghana",
    postalCode: "GD-128-3904",
    lat: 5.6361,
    lng: -0.1658,
    landmarkNote: "Two buildings past A&C Mall junction",
  },
  {
    address: "12 South Bridge, Old Town",
    city: "Edinburgh",
    region: "Scotland",
    country: "United Kingdom",
    postalCode: "EH1 1LL",
    lat: 55.9486,
    lng: -3.1883,
    landmarkNote: "Ring buzzer #3B on arrival",
  },
  {
    address: "19 Prempeh II Street, Adum",
    city: "Kumasi",
    region: "Ashanti Region",
    country: "Ghana",
    postalCode: "AK-039-5120",
    lat: 6.6885,
    lng: -1.6244,
    landmarkNote: "Next to the regional craft showroom",
  },
  {
    address: "14 Clifton Down Road, Clifton",
    city: "Bristol",
    region: "South West",
    country: "United Kingdom",
    postalCode: "BS8 4BF",
    lat: 51.4553,
    lng: -2.6179,
    landmarkNote: "Leave with reception if unavailable",
  },
  {
    address: "15 Hospital Road, Central",
    city: "Tamale",
    region: "Northern Region",
    country: "Ghana",
    postalCode: "NT-0012-4410",
    lat: 9.4008,
    lng: -0.8393,
    landmarkNote: "Direct studio pickup & courier verification",
  },
  {
    address: "176 Finchley Road, Hampstead",
    city: "London",
    region: "Greater London",
    country: "United Kingdom",
    postalCode: "NW3 6BP",
    lat: 51.5517,
    lng: -0.1806,
    landmarkNote: "Side courtyard entrance on Platt's Lane",
  },
  {
    address: "62 Seventh Avenue, Ridge",
    city: "Accra",
    region: "Greater Accra",
    country: "Ghana",
    postalCode: "GA-052-9103",
    lat: 5.5612,
    lng: -0.1969,
    landmarkNote: "Call WhatsApp number 5 mins before arrival",
  },
  {
    address: "80 High Street",
    city: "Winchester",
    region: "Hampshire",
    country: "United Kingdom",
    postalCode: "SO23 9AT",
    lat: 51.0632,
    lng: -1.3131,
    landmarkNote: "Timber door beside the guildhall arch",
  },
];

const BUYER_PROFILES = [
  {
    name: "Ama Osei-Bonsu",
    email: "ama.osei@gmail.com",
    phone: "+233 24 481 9201",
    avatar: "/imgs/products/p-2.jpg",
  },
  {
    name: "Jess Cohen",
    email: "jess.cohen@icloud.com",
    phone: "+44 7700 900412",
    avatar: "/imgs/products/p-1.jpg",
  },
  {
    name: "Kwame Mensah",
    email: "kwame.mensah@gmail.com",
    phone: "+233 20 714 3380",
    avatar: "/imgs/products/p-3.jpg",
  },
  {
    name: "Reaz Nahid",
    email: "reaz@hotmail.com",
    phone: "+44 7700 900644",
    avatar: "/imgs/products/p-7.jpg",
  },
  {
    name: "Efua Asante",
    email: "efua.asante@gmail.com",
    phone: "+233 55 392 1044",
    avatar: "/imgs/products/p-4.jpg",
  },
  {
    name: "Ramisa Sanjana",
    email: "ramisa@gmail.com",
    phone: "+44 7700 900312",
    avatar: "/imgs/products/p-6.jpg",
  },
  {
    name: "Daniel Boateng",
    email: "d.boateng@outlook.com",
    phone: "+233 24 910 5567",
    avatar: "/imgs/products/p-14.jpg",
  },
  {
    name: "Mohua Amin",
    email: "mohua@gmail.com",
    phone: "+44 7700 900418",
    avatar: "/imgs/products/p-10.jpg",
  },
  {
    name: "Abena Owusu",
    email: "abena.owusu@gmail.com",
    phone: "+233 27 604 1829",
    avatar: "/imgs/products/p-15.jpg",
  },
  {
    name: "Sakib Al Baky",
    email: "sakib@yahoo.com",
    phone: "+44 7700 900893",
    avatar: "/imgs/products/p-11.jpg",
  },
] as const;

const PAYMENT_METHODS: readonly OrderPaymentMethod[] = [
  "Store Credit",
  "Visa 4444",
  "Paystack •• 4821",
  "Visa 4444",
  "MTN MoMo",
  "Visa 4444",
  "Store Credit",
  "Mastercard 8819",
];

const FULFILLMENT_STATUSES: readonly AdminOrderFulfillmentStatus[] = [
  "Delivered",
  "Shipped",
  "Processing",
  "Delivered",
  "Shipped",
  "Delivered",
  "Processing",
  "Returned",
];

function buildInitialOrders(): AdminOrderRecord[] {
  const records: AdminOrderRecord[] = [];

  // 100 deterministic records -> 10 pages at 10 items per page (1 2 3 ... 10)
  for (let i = 0; i < 100; i++) {
    const orderNumber = 443273829 + i;
    const primaryProduct = CATALOG_PRODUCTS[i % CATALOG_PRODUCTS.length];
    const secondaryProduct =
      CATALOG_PRODUCTS[(i + 4) % CATALOG_PRODUCTS.length];

    const buyer = BUYER_PROFILES[i % BUYER_PROFILES.length];
    const pin = VERIFIED_GEO_LOCATIONS[i % VERIFIED_GEO_LOCATIONS.length];
    const paymentMethod = PAYMENT_METHODS[i % PAYMENT_METHODS.length];
    const status = FULFILLMENT_STATUSES[i % FULFILLMENT_STATUSES.length];

    const primaryQty = 1 + (i % 2);
    const includeSecondItem = i % 3 === 0;

    const items: OrderLineItem[] = [
      {
        productId: primaryProduct.id,
        title: primaryProduct.title,
        image: primaryProduct.image,
        size: primaryProduct.sizes[0] ?? "L",
        quantity: primaryQty,
        unitPrice: primaryProduct.numericPrice,
      },
    ];

    if (includeSecondItem) {
      items.push({
        productId: secondaryProduct.id,
        title: secondaryProduct.title,
        image: secondaryProduct.image,
        size: secondaryProduct.sizes[0] ?? "M",
        quantity: 1,
        unitPrice: secondaryProduct.numericPrice,
      });
    }

    const shippingFee = pin.country === "Ghana" ? 5.0 : 12.0;
    const subtotal = items.reduce(
      (sum, li) => sum + li.unitPrice * li.quantity,
      0,
    );
    const total = Number((subtotal + shippingFee).toFixed(2));

    const day = Math.max(1, 20 - Math.floor(i / 5));
    const dateStr = `12/${String(day).padStart(2, "0")}/26`;
    const hour = 9 + (i % 11);
    const minute = String((i * 13) % 60).padStart(2, "0");

    records.push({
      uid: `ord-rec-${i + 1}`,
      orderId: `#${orderNumber}`,
      collectionItem: includeSecondItem
        ? `${primaryProduct.title} +1`
        : primaryProduct.title,
      buyer: buyer.name,
      buyerEmail: buyer.email,
      buyerPhone: buyer.phone,
      buyerAvatar: buyer.avatar,
      date: dateStr,
      placedAtTime: `${hour}:${minute} GMT`,
      total,
      shippingFee,
      paymentMethod,
      status,
      deliveryPin: pin,
      items,
    });
  }

  return records;
}

export const INITIAL_ADMIN_ORDERS: readonly AdminOrderRecord[] =
  buildInitialOrders();

const VERIFIED_ORDERS_STORAGE_KEY = "dsmocks_verified_paystack_orders_v1";
const EMPTY_VERIFIED_ORDERS: readonly AdminOrderRecord[] = [];
let cachedOrdersJson: string | null = null;
let cachedVerifiedOrders: readonly AdminOrderRecord[] = EMPTY_VERIFIED_ORDERS;
const orderListeners = new Set<() => void>();

export function subscribeVerifiedAdminOrders(onStoreChange: () => void) {
  orderListeners.add(onStoreChange);
  return () => {
    orderListeners.delete(onStoreChange);
  };
}

export function getVerifiedAdminOrdersServerSnapshot(): readonly AdminOrderRecord[] {
  return EMPTY_VERIFIED_ORDERS;
}

export function loadVerifiedAdminOrders(): readonly AdminOrderRecord[] {
  if (typeof window === "undefined") return EMPTY_VERIFIED_ORDERS;
  try {
    const raw = window.localStorage.getItem(VERIFIED_ORDERS_STORAGE_KEY);
    if (raw === cachedOrdersJson) return cachedVerifiedOrders;
    cachedOrdersJson = raw;
    if (!raw) {
      cachedVerifiedOrders = EMPTY_VERIFIED_ORDERS;
      return cachedVerifiedOrders;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedVerifiedOrders = Array.isArray(parsed)
      ? (parsed as AdminOrderRecord[])
      : EMPTY_VERIFIED_ORDERS;
    return cachedVerifiedOrders;
  } catch {
    return EMPTY_VERIFIED_ORDERS;
  }
}

export function upsertVerifiedAdminOrder(order: AdminOrderRecord): void {
  if (typeof window === "undefined") return;
  try {
    const existing = [...loadVerifiedAdminOrders()];
    const idx = existing.findIndex(
      (item) => item.uid === order.uid || item.orderId === order.orderId,
    );
    if (idx >= 0) {
      existing[idx] = order;
    } else {
      existing.unshift(order);
    }
    const nextRaw = JSON.stringify(existing);
    window.localStorage.setItem(VERIFIED_ORDERS_STORAGE_KEY, nextRaw);
    cachedOrdersJson = nextRaw;
    cachedVerifiedOrders = existing;
    orderListeners.forEach((fn) => fn());
  } catch {
    // Ignore storage quota errors cleanly
  }
}
