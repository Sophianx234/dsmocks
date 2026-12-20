export interface SalesPoint {
  label: string;
  fullDate: string;
  revenue: number;
}

export interface DateRangePreset {
  id: string;
  label: string;
  comparisonText: string;
  revenue: string;
  revenueDelta: string;
  orders: string;
  ordersDelta: string;
  customers: string;
  customersDelta: string;
  conversionRate: string;
  conversionDelta: string;
}

export const DATE_RANGE_PRESETS: readonly DateRangePreset[] = [
  {
    id: "current-30",
    label: "Nov 20 – Dec 20, 2026",
    comparisonText: "vs Oct 21 – Nov 19, 2026",
    revenue: "£128,430",
    revenueDelta: "18.6%",
    orders: "1,245",
    ordersDelta: "12.4%",
    customers: "8,426",
    customersDelta: "9.2%",
    conversionRate: "3.42%",
    conversionDelta: "6.7%",
  },
  {
    id: "prev-30",
    label: "Oct 21 – Nov 19, 2026",
    comparisonText: "vs Sep 21 – Oct 20, 2026",
    revenue: "£108,290",
    revenueDelta: "14.1%",
    orders: "1,108",
    ordersDelta: "9.8%",
    customers: "7,716",
    customersDelta: "7.5%",
    conversionRate: "3.21%",
    conversionDelta: "4.3%",
  },
  {
    id: "quarter",
    label: "Oct 1 – Dec 20, 2026",
    comparisonText: "vs Q3 2026",
    revenue: "£342,880",
    revenueDelta: "22.4%",
    orders: "3,490",
    ordersDelta: "16.2%",
    customers: "19,840",
    customersDelta: "13.8%",
    conversionRate: "3.58%",
    conversionDelta: "8.1%",
  },
];

export const DAILY_SALES_SERIES: readonly SalesPoint[] = [
  { label: "Nov 20", fullDate: "Nov 20", revenue: 1350 },
  { label: "", fullDate: "Nov 21", revenue: 1850 },
  { label: "", fullDate: "Nov 22", revenue: 3600 },
  { label: "", fullDate: "Nov 24", revenue: 2150 },
  { label: "", fullDate: "Nov 25", revenue: 2300 },
  { label: "Nov 27", fullDate: "Nov 27", revenue: 1800 },
  { label: "", fullDate: "Nov 28", revenue: 2050 },
  { label: "", fullDate: "Nov 30", revenue: 3500 },
  { label: "", fullDate: "Dec 1", revenue: 2650 },
  { label: "Dec 4", fullDate: "Dec 4", revenue: 4050 },
  { label: "", fullDate: "Dec 5", revenue: 3650 },
  { label: "", fullDate: "Dec 6", revenue: 3750 },
  { label: "", fullDate: "Dec 7", revenue: 2700 },
  { label: "", fullDate: "Dec 8", revenue: 2850 },
  { label: "", fullDate: "Dec 9", revenue: 2150 },
  { label: "", fullDate: "Dec 10", revenue: 2550 },
  { label: "Dec 11", fullDate: "Dec 11", revenue: 1950 },
  { label: "", fullDate: "Dec 12", revenue: 3350 },
  { label: "", fullDate: "Dec 13", revenue: 3500 },
  { label: "", fullDate: "Dec 14", revenue: 5450 },
  { label: "", fullDate: "Dec 15", revenue: 4100 },
  { label: "Dec 17", fullDate: "Dec 17", revenue: 5050 },
  { label: "", fullDate: "Dec 18", revenue: 6320 },
  { label: "", fullDate: "Dec 19", revenue: 5300 },
  { label: "", fullDate: "Dec 19 PM", revenue: 7350 },
  { label: "", fullDate: "Dec 20 AM", revenue: 5850 },
  { label: "Dec 20", fullDate: "Dec 20", revenue: 7420 },
];

export const WEEKLY_SALES_SERIES: readonly SalesPoint[] = [
  { label: "Wk 1", fullDate: "Week of Nov 1", revenue: 22400 },
  { label: "Wk 2", fullDate: "Week of Nov 8", revenue: 26100 },
  { label: "Wk 3", fullDate: "Week of Nov 15", revenue: 24800 },
  { label: "Wk 4", fullDate: "Week of Nov 22", revenue: 29400 },
  { label: "Wk 5", fullDate: "Week of Nov 29", revenue: 31900 },
  { label: "Wk 6", fullDate: "Week of Dec 6", revenue: 34850 },
  { label: "Wk 7", fullDate: "Week of Dec 13", revenue: 41200 },
];

export const MONTHLY_SALES_SERIES: readonly SalesPoint[] = [
  { label: "Jul", fullDate: "July 2026", revenue: 76400 },
  { label: "Aug", fullDate: "August 2026", revenue: 82900 },
  { label: "Sep", fullDate: "September 2026", revenue: 91200 },
  { label: "Oct", fullDate: "October 2026", revenue: 99800 },
  { label: "Nov", fullDate: "November 2026", revenue: 112600 },
  { label: "Dec", fullDate: "December 2026", revenue: 128430 },
];

export const SIDEBAR_SPARKLINE_SERIES = [
  { idx: 1, v: 21 },
  { idx: 2, v: 32 },
  { idx: 3, v: 27 },
  { idx: 4, v: 38 },
  { idx: 5, v: 31 },
  { idx: 6, v: 46 },
  { idx: 7, v: 39 },
  { idx: 8, v: 42 },
  { idx: 9, v: 53 },
  { idx: 10, v: 44 },
  { idx: 11, v: 64 },
  { idx: 12, v: 76 },
];

export interface InventoryAlertItem {
  id: string;
  productId: string;
  title: string;
  statusText: string;
  remaining: number;
  image: string;
}

export const INVENTORY_ALERTS: readonly InventoryAlertItem[] = [
  {
    id: "inv-1",
    productId: "p-3",
    title: "Midnight Woven Batakari",
    statusText: "Stock running low",
    remaining: 12,
    image: "/imgs/products/p-3.jpg",
  },
  {
    id: "inv-2",
    productId: "p-7",
    title: "Cobalt Embroidered Blouse",
    statusText: "Stock running low",
    remaining: 18,
    image: "/imgs/products/p-7.jpg",
  },
  {
    id: "inv-3",
    productId: "p-11",
    title: "Structured Indigo Kufi Cap",
    statusText: "Low stock",
    remaining: 25,
    image: "/imgs/products/p-11.jpg",
  },
];

export type OrderStatus = "Delivered" | "Processing" | "Shipped";

export interface AdminOrderRow {
  id: string;
  customer: string;
  email: string;
  avatar: string;
  date: string;
  amount: string;
  itemsCount: number;
  status: OrderStatus;
}

export const ADMIN_ORDERS: readonly AdminOrderRow[] = [
  {
    id: "#ORD-1045",
    customer: "Ama Osei-Bonsu",
    email: "ama.osei@example.com",
    avatar: "/imgs/products/p-2.jpg",
    date: "Dec 19, 2026",
    amount: "£129.99",
    itemsCount: 2,
    status: "Delivered",
  },
  {
    id: "#ORD-1044",
    customer: "Kwame Mensah",
    email: "kwame.m@example.com",
    avatar: "/imgs/products/p-3.jpg",
    date: "Dec 19, 2026",
    amount: "£89.00",
    itemsCount: 1,
    status: "Processing",
  },
  {
    id: "#ORD-1043",
    customer: "Efua Asante",
    email: "efua.asante@example.com",
    avatar: "/imgs/products/p-7.jpg",
    date: "Dec 18, 2026",
    amount: "£59.99",
    itemsCount: 1,
    status: "Shipped",
  },
  {
    id: "#ORD-1042",
    customer: "Daniel Boateng",
    email: "d.boateng@example.com",
    avatar: "/imgs/products/p-14.jpg",
    date: "Dec 18, 2026",
    amount: "£199.00",
    itemsCount: 3,
    status: "Delivered",
  },
  {
    id: "#ORD-1041",
    customer: "Abena Owusu",
    email: "abena.owusu@example.com",
    avatar: "/imgs/products/p-1.jpg",
    date: "Dec 17, 2026",
    amount: "£39.90",
    itemsCount: 1,
    status: "Processing",
  },
  {
    id: "#ORD-1040",
    customer: "Kojo Tetteh",
    email: "kojo.tetteh@example.com",
    avatar: "/imgs/products/p-4.jpg",
    date: "Dec 16, 2026",
    amount: "£179.90",
    itemsCount: 2,
    status: "Delivered",
  },
  {
    id: "#ORD-1039",
    customer: "Nana Akua",
    email: "nana.akua@example.com",
    avatar: "/imgs/products/p-6.jpg",
    date: "Dec 15, 2026",
    amount: "£124.00",
    itemsCount: 1,
    status: "Shipped",
  },
];

export const CUSTOMER_SEGMENTS = [
  { name: "New Customers", share: 35, color: "#239B6C" },
  { name: "Returning Customers", share: 45, color: "#0656BE" },
  { name: "Loyal Customers", share: 20, color: "#EBB434" },
] as const;

export interface TopPerformingProduct {
  id: string;
  productId: string;
  title: string;
  soldLabel: string;
  revenueLabel: string;
  image: string;
}

export const TOP_PERFORMING_PRODUCTS: readonly TopPerformingProduct[] = [
  {
    id: "top-1",
    productId: "p-3",
    title: "Midnight Woven Batakari",
    soldLabel: "1,245 sold",
    revenueLabel: "£28,420",
    image: "/imgs/products/p-3.jpg",
  },
  {
    id: "top-2",
    productId: "p-5",
    title: "Handloom Strip Tote Bag",
    soldLabel: "982 sold",
    revenueLabel: "£19,640",
    image: "/imgs/products/p-5.jpg",
  },
  {
    id: "top-3",
    productId: "p-7",
    title: "Cobalt Embroidered Blouse",
    soldLabel: "876 sold",
    revenueLabel: "£17,520",
    image: "/imgs/products/p-7.jpg",
  },
  {
    id: "top-4",
    productId: "p-1",
    title: "Ochre Strip Playsuit",
    soldLabel: "765 sold",
    revenueLabel: "£11,475",
    image: "/imgs/products/p-1.jpg",
  },
  {
    id: "top-5",
    productId: "p-11",
    title: "Structured Indigo Kufi Cap",
    soldLabel: "612 sold",
    revenueLabel: "£9,180",
    image: "/imgs/products/p-11.jpg",
  },
];
