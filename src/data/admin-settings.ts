import type { OrderDeliveryPin } from "@/data/admin-orders";

export type SettingsTabId =
  | "My details"
  | "Profile"
  | "Password"
  | "Team"
  | "Billings"
  | "Plan"
  | "Email"
  | "Notifications";

export const SETTINGS_TABS: readonly SettingsTabId[] = [
  "My details",
  "Profile",
  "Password",
  "Team",
  "Billings",
  "Plan",
  "Email",
  "Notifications",
];

export type BillingInvoiceStatus = "Pending" | "Cancelled" | "Refund" | "Paid";

export interface SavedBillingCard {
  id: string;
  brand: "mastercard" | "visa";
  holderName: string;
  cardNumber: string;
  expiry: string;
  cvv: string;
  isPrimary: boolean;
}

export const INITIAL_SAVED_CARDS: readonly SavedBillingCard[] = [
  {
    id: "card-1",
    brand: "mastercard",
    holderName: "Olivia Mensah",
    cardNumber: "8269 9620 9292 2538",
    expiry: "02 / 2028",
    cvv: "8421",
    isPrimary: true,
  },
];

export interface BillingHistoryRecord {
  id: string;
  invoiceTitle: string;
  orderReference: string;
  buyerName: string;
  buyerEmail: string;
  date: string;
  amountGbp: number;
  status: BillingInvoiceStatus;
  trackingCode: string;
  addressShort: string;
  deliveryPin: OrderDeliveryPin;
}

export const INITIAL_BILLING_HISTORY: readonly BillingHistoryRecord[] = [
  {
    id: "inv-1",
    invoiceTitle: "Atelier Account Sale #1045",
    orderReference: "#443273829",
    buyerName: "Ama Osei-Bonsu",
    buyerEmail: "ama.osei@gmail.com",
    date: "Dec 18, 2026",
    amountGbp: 3050,
    status: "Pending",
    trackingCode: "LM580405575GH",
    addressShort: "14 Fourth Circular Rd, Cantonments",
    deliveryPin: {
      address: "14 Fourth Circular Road, Cantonments",
      city: "Accra",
      region: "Greater Accra",
      country: "Ghana",
      postalCode: "GL-045-8821",
      lat: 5.5784,
      lng: -0.1731,
      landmarkNote: "White gate opposite the embassy residence",
    },
  },
  {
    id: "inv-2",
    invoiceTitle: "Ceremonial Batch Sale #1042",
    orderReference: "#443273830",
    buyerName: "Mohua Amin",
    buyerEmail: "mohua@gmail.com",
    date: "Dec 14, 2026",
    amountGbp: 1050,
    status: "Cancelled",
    trackingCode: "AZ938540353UK",
    addressShort: "405 Kings Road, Chelsea, London",
    deliveryPin: {
      address: "405 Kings Road, Chelsea",
      city: "London",
      region: "Greater London",
      country: "United Kingdom",
      postalCode: "SW10 0BB",
      lat: 51.4837,
      lng: -0.1764,
      landmarkNote: "Concierge desk at Ground Floor atrium",
    },
  },
  {
    id: "inv-3",
    invoiceTitle: "Paystack Storefront Subscription",
    orderReference: "#443273831",
    buyerName: "Kwame Mensah",
    buyerEmail: "kwame.mensah@gmail.com",
    date: "Dec 09, 2026",
    amountGbp: 800,
    status: "Refund",
    trackingCode: "3S331605504GH",
    addressShort: "19 Prempeh II Street, Adum, Kumasi",
    deliveryPin: {
      address: "19 Prempeh II Street, Adum",
      city: "Kumasi",
      region: "Ashanti Region",
      country: "Ghana",
      postalCode: "AK-039-5120",
      lat: 6.6885,
      lng: -1.6244,
      landmarkNote: "Next to the regional craft showroom",
    },
  },
  {
    id: "inv-4",
    invoiceTitle: "Northern Loom Wholesale #1038",
    orderReference: "#443273832",
    buyerName: "Reaz Nahid",
    buyerEmail: "reaz@hotmail.com",
    date: "Nov 28, 2026",
    amountGbp: 2420,
    status: "Paid",
    trackingCode: "DH774120984UK",
    addressShort: "12 South Bridge, Edinburgh",
    deliveryPin: {
      address: "12 South Bridge, Old Town",
      city: "Edinburgh",
      region: "Scotland",
      country: "United Kingdom",
      postalCode: "EH1 1LL",
      lat: 55.9486,
      lng: -3.1883,
      landmarkNote: "Ring buzzer #3B on arrival",
    },
  },
  {
    id: "inv-5",
    invoiceTitle: "Tamale Cotton Strip Dispatch #1034",
    orderReference: "#443273833",
    buyerName: "Daniel Boateng",
    buyerEmail: "d.boateng@outlook.com",
    date: "Nov 19, 2026",
    amountGbp: 1640,
    status: "Pending",
    trackingCode: "SP901248331GH",
    addressShort: "15 Hospital Road, Tamale",
    deliveryPin: {
      address: "15 Hospital Road, Central",
      city: "Tamale",
      region: "Northern Region",
      country: "Ghana",
      postalCode: "NT-0012-4410",
      lat: 9.4008,
      lng: -0.8393,
      landmarkNote: "Direct studio pickup & courier verification",
    },
  },
];

export interface TeamMemberSetting {
  id: string;
  name: string;
  role: string;
  email: string;
  location: string;
  active: boolean;
}

export const INITIAL_TEAM_MEMBERS: readonly TeamMemberSetting[] = [
  {
    id: "tm-1",
    name: "Olivia Mensah",
    role: "Store Admin & Lead Merchandiser",
    email: "olivia.mensah@dsmocks.com",
    location: "Cantonments Atelier, Accra",
    active: true,
  },
  {
    id: "tm-2",
    name: "Ibrahim Mahama",
    role: "Northern Loom Operations Lead",
    email: "ibrahim.m@dsmocks.com",
    location: "Tamale Weaving Hub",
    active: true,
  },
  {
    id: "tm-3",
    name: "Efua Mensima",
    role: "Fulfillment & International Dispatch",
    email: "dispatch@dsmocks.com",
    location: "Accra Logistics Desk",
    active: true,
  },
];
