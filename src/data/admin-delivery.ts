export type DeliveryZoneScope =
  | "Greater Accra"
  | "Regional Ghana"
  | "International";

export type DeliveryZoneTab =
  | "All Zones"
  | "Greater Accra"
  | "Regional Ghana"
  | "International"
  | "Active Only";

export const DELIVERY_ZONE_TABS: readonly DeliveryZoneTab[] = [
  "All Zones",
  "Greater Accra",
  "Regional Ghana",
  "International",
  "Active Only",
];

export interface GeneralDeliveryRules {
  freeDeliveryEnabled: boolean;
  freeDeliveryThresholdGhs: number;
  storePickupEnabled: boolean;
  pickupAddress: string;
  pickupHours: string;
  pickupInstructions: string;
  defaultDispatchNote: string;
}

export const INITIAL_DELIVERY_RULES: GeneralDeliveryRules = {
  freeDeliveryEnabled: true,
  freeDeliveryThresholdGhs: 1500,
  storePickupEnabled: true,
  pickupAddress:
    "14 Fourth Circular Road, Cantonments, Accra — D smocks Atelier 2B",
  pickupHours: "Mon – Sat, 9:00 AM – 6:00 PM GMT",
  pickupInstructions:
    "Present your order confirmation email or WhatsApp receipt at the showroom desk. Complimentary sleeve and hem pressing available on collection.",
  defaultDispatchNote:
    "Orders placed before 2:00 PM GMT dispatch the next business day.",
};

export interface DeliveryZoneRecord {
  id: string;
  name: string;
  scope: DeliveryZoneScope;
  areas: readonly string[];
  feeGhs: number;
  estimatedWindow: string;
  freeDeliveryEligible: boolean;
  courierName: string;
  courierPhone: string;
  active: boolean;
}

export const INITIAL_DELIVERY_ZONES: readonly DeliveryZoneRecord[] = [
  {
    id: "zone-accra-metro",
    name: "Accra Metro",
    scope: "Greater Accra",
    areas: [
      "Cantonments",
      "Osu",
      "East Legon",
      "Airport Residential",
      "Labone",
      "Ridge",
      "Dzorwulu",
    ],
    feeGhs: 35,
    estimatedWindow: "Same day – 24 hrs",
    freeDeliveryEligible: true,
    courierName: "Kwabena Ofori (Atelier Dispatch)",
    courierPhone: "+233 24 619 8820",
    active: true,
  },
  {
    id: "zone-accra-outskirts",
    name: "Greater Accra Outskirts",
    scope: "Greater Accra",
    areas: [
      "Tema",
      "Spintex",
      "Adenta",
      "Madina",
      "Achimota",
      "Dansoman",
      "Kasoa",
    ],
    feeGhs: 55,
    estimatedWindow: "1–2 business days",
    freeDeliveryEligible: true,
    courierName: "Nii Armah Rider Collective",
    courierPhone: "+233 55 402 9134",
    active: true,
  },
  {
    id: "zone-ashanti-kumasi",
    name: "Kumasi & Ashanti Metro",
    scope: "Regional Ghana",
    areas: ["Adum", "KNUST", "Ahodwo", "Asokwa", "Bantama", "Ejisu"],
    feeGhs: 80,
    estimatedWindow: "1–2 business days",
    freeDeliveryEligible: true,
    courierName: "VIP & OA Intercity Express",
    courierPhone: "+233 20 845 3109",
    active: true,
  },
  {
    id: "zone-northern-loom",
    name: "Tamale & Northern Corridor",
    scope: "Regional Ghana",
    areas: ["Tamale Central", "Bolgatanga", "Navrongo", "Wa", "Yendi"],
    feeGhs: 85,
    estimatedWindow: "2–3 business days",
    freeDeliveryEligible: true,
    courierName: "Savannah Loom Shuttle",
    courierPhone: "+233 24 377 6401",
    active: true,
  },
  {
    id: "zone-regional-ghana",
    name: "Regional Delivery (Coastal & Western)",
    scope: "Regional Ghana",
    areas: [
      "Takoradi",
      "Cape Coast",
      "Koforidua",
      "Ho",
      "Sunyani",
      "Techiman",
    ],
    feeGhs: 95,
    estimatedWindow: "2–4 business days",
    freeDeliveryEligible: true,
    courierName: "Speedaf Ghana Express",
    courierPhone: "+233 30 294 7712",
    active: true,
  },
  {
    id: "zone-ecowas",
    name: "West Africa Regional (ECOWAS)",
    scope: "International",
    areas: ["Lagos", "Abuja", "Abidjan", "Lomé", "Cotonou", "Dakar"],
    feeGhs: 290,
    estimatedWindow: "3–5 business days",
    freeDeliveryEligible: false,
    courierName: "DHL Express West Africa",
    courierPhone: "+233 30 221 3090",
    active: false,
  },
  {
    id: "zone-international-express",
    name: "International Express (UK, EU & North America)",
    scope: "International",
    areas: [
      "London",
      "Manchester",
      "New York",
      "Toronto",
      "Berlin",
      "Amsterdam",
    ],
    feeGhs: 540,
    estimatedWindow: "4–7 business days",
    freeDeliveryEligible: false,
    courierName: "DHL Express Accra (Airport City)",
    courierPhone: "+233 30 221 3090",
    active: true,
  },
];

export interface CourierContactRecord {
  id: string;
  name: string;
  phoneWhatsapp: string;
  coverageArea: string;
  notes: string;
}

export const INITIAL_COURIER_CONTACTS: readonly CourierContactRecord[] = [
  {
    id: "cour-1",
    name: "Kwabena Ofori (Atelier Motorbike Dispatch)",
    phoneWhatsapp: "+233 24 619 8820",
    coverageArea: "Accra Metro, Cantonments, Osu & East Legon",
    notes:
      "Primary dedicated rider for boxed smocks and same-day showroom orders (8:30 AM – 7:00 PM).",
  },
  {
    id: "cour-2",
    name: "Nii Armah Rider Collective",
    phoneWhatsapp: "+233 55 402 9134",
    coverageArea: "Tema, Spintex, Adenta, Madina & Greater Accra Outskirts",
    notes:
      "Morning and afternoon batch pickups; supports cashless MoMo delivery confirmation.",
  },
  {
    id: "cour-3",
    name: "VIP & OA Intercity Parcel Desk",
    phoneWhatsapp: "+233 20 845 3109",
    coverageArea: "Kumasi, Tamale, Bolgatanga & Sunyani",
    notes:
      "Dispatches from Circle terminal at 6:00 AM and 3:30 PM daily; send waybill photo via WhatsApp.",
  },
  {
    id: "cour-4",
    name: "Speedaf Ghana Express",
    phoneWhatsapp: "+233 30 294 7712",
    coverageArea: "Takoradi, Cape Coast, Ho, Koforidua & Nationwide",
    notes:
      "Tracked door-to-door regional courier; manifest cutoff at 1:30 PM GMT.",
  },
  {
    id: "cour-5",
    name: "DHL Express Accra (Airport City)",
    phoneWhatsapp: "+233 30 221 3090",
    coverageArea: "United Kingdom, Europe, USA, Canada & ECOWAS",
    notes:
      "Export account #GH-44918; attach woven-cotton origin certificate for 3+ ceremonial pieces.",
  },
];
