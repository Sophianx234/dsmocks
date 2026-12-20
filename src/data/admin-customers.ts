export type CustomerRegionSegment = "Europe" | "Asia" | "Others";

export type CustomerTabFilter =
  | "All Customers"
  | "New Customers"
  | "From Europe"
  | "Asia"
  | "Others";

export const CUSTOMER_TABS: readonly CustomerTabFilter[] = [
  "All Customers",
  "New Customers",
  "From Europe",
  "Asia",
  "Others",
];

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  location: string;
  orders: number;
  spent: number;
  avatar: string;
  region: CustomerRegionSegment;
  isNew: boolean;
  joinedDate: string;
  phone: string;
}

export const CUSTOMER_AVATAR_POOL = [
  "/imgs/products/p-1.jpg",
  "/imgs/products/p-2.jpg",
  "/imgs/products/p-3.jpg",
  "/imgs/products/p-4.jpg",
  "/imgs/products/p-6.jpg",
  "/imgs/products/p-7.jpg",
  "/imgs/products/p-10.jpg",
  "/imgs/products/p-14.jpg",
  "/imgs/products/p-15.jpg",
] as const;

const PAGE_ONE_CUSTOMERS: readonly AdminCustomerRow[] = [
  {
    id: "cust-001",
    name: "Ramisa Sanjana",
    email: "ramisa@gmail.com",
    location: "14 Clifton Down Road, UK",
    orders: 7,
    spent: 3331.0,
    avatar: "/imgs/products/p-1.jpg",
    region: "Europe",
    isNew: true,
    joinedDate: "Dec 14, 2026",
    phone: "+44 7700 900312",
  },
  {
    id: "cust-002",
    name: "Mohua Amin",
    email: "mohua@gmail.com",
    location: "405 Kings Road, Chelsea, London",
    orders: 44,
    spent: 74331.0,
    avatar: "/imgs/products/p-2.jpg",
    region: "Europe",
    isNew: false,
    joinedDate: "Mar 08, 2025",
    phone: "+44 7700 900418",
  },
  {
    id: "cust-003",
    name: "Estiaq Noor",
    email: "estiaqnoor@gmail.com",
    location: "176 Finchley Road, London",
    orders: 4,
    spent: 2331.0,
    avatar: "/imgs/products/p-3.jpg",
    region: "Europe",
    isNew: true,
    joinedDate: "Dec 18, 2026",
    phone: "+44 7700 900529",
  },
  {
    id: "cust-004",
    name: "Reaz Nahid",
    email: "reaz@hotmail.com",
    location: "12 South Bridge, Edinburgh, UK",
    orders: 27,
    spent: 44131.89,
    avatar: "/imgs/products/p-7.jpg",
    region: "Europe",
    isNew: false,
    joinedDate: "Jul 22, 2025",
    phone: "+44 7700 900644",
  },
  {
    id: "cust-005",
    name: "Rabbi Amin",
    email: "amin@yourmail.com",
    location: "176 Finchley Road, London",
    orders: 16,
    spent: 7331.0,
    avatar: "/imgs/products/p-14.jpg",
    region: "Europe",
    isNew: false,
    joinedDate: "Jan 19, 2026",
    phone: "+44 7700 900711",
  },
  {
    id: "cust-006",
    name: "Sakib Al Baky",
    email: "sakib@yahoo.com",
    location: "405 Kings Road, Chelsea, London",
    orders: 47,
    spent: 8231.0,
    avatar: "/imgs/products/p-6.jpg",
    region: "Europe",
    isNew: false,
    joinedDate: "Nov 03, 2024",
    phone: "+44 7700 900893",
  },
  {
    id: "cust-007",
    name: "Maria Nur",
    email: "maria@gmail.com",
    location: "80 High Street, Winchester",
    orders: 12,
    spent: 9631.0,
    avatar: "/imgs/products/p-4.jpg",
    region: "Europe",
    isNew: false,
    joinedDate: "May 11, 2026",
    phone: "+44 7700 900904",
  },
  {
    id: "cust-008",
    name: "Ahmed Baky",
    email: "ahmed.baky@gmail.com",
    location: "80 High Street, Winchester",
    orders: 12,
    spent: 9631.0,
    avatar: "/imgs/products/p-10.jpg",
    region: "Europe",
    isNew: true,
    joinedDate: "Dec 09, 2026",
    phone: "+44 7700 900958",
  },
];

const GENERATED_NAMES = [
  "Ama Osei-Bonsu",
  "Kwame Mensah",
  "Efua Asante",
  "Daniel Boateng",
  "Abena Owusu",
  "Kojo Tetteh",
  "Nana Akua",
  "Kenji Takahashi",
  "Mei Lin Tan",
  "Arjun Mehta",
  "Soraia Silva",
  "Lucas Lindqvist",
  "Claire Moreau",
  "Tariq Al-Mansoor",
  "Yuna Park",
  "Kofi Agyemang",
  "Hannah Richter",
  "Mateo Rossi",
  "Priya Nair",
  "Chidi Okafor",
  "Elena Novak",
  "Haruto Sato",
  "Adwoa Serwaa",
  "Oliver Bennett",
] as const;

const REGION_ADDRESSES: readonly {
  location: string;
  region: CustomerRegionSegment;
  phonePrefix: string;
}[] = [
  {
    location: "24 Cantonments Road, Accra, Ghana",
    region: "Others",
    phonePrefix: "+233 24 4",
  },
  {
    location: "19 Rue de Rivoli, Paris, France",
    region: "Europe",
    phonePrefix: "+33 6 42 ",
  },
  {
    location: "88 Orchard Road, Singapore",
    region: "Asia",
    phonePrefix: "+65 9123 ",
  },
  {
    location: "310 Marylebone High St, London, UK",
    region: "Europe",
    phonePrefix: "+44 7700 ",
  },
  {
    location: "4-12-8 Jingumae, Shibuya, Tokyo",
    region: "Asia",
    phonePrefix: "+81 90 41",
  },
  {
    location: "15 Hospital Road, Tamale, Ghana",
    region: "Others",
    phonePrefix: "+233 20 8",
  },
  {
    location: "62 Kurfürstendamm, Berlin, Germany",
    region: "Europe",
    phonePrefix: "+49 151 2",
  },
  {
    location: "102 Teheran-ro, Gangnam, Seoul",
    region: "Asia",
    phonePrefix: "+82 10 64",
  },
  {
    location: "518 Mercer Street, New York, USA",
    region: "Others",
    phonePrefix: "+1 212 55",
  },
  {
    location: "27 Keizersgracht, Amsterdam, NL",
    region: "Europe",
    phonePrefix: "+31 6 381",
  },
];

function buildInitialCustomers(): AdminCustomerRow[] {
  const rows: AdminCustomerRow[] = [...PAGE_ONE_CUSTOMERS];

  // 192 total entries -> 24 pages at 8 entries per page (matching < 1 2 3 4 5 6 ... 24 >)
  for (let idx = 9; idx <= 192; idx++) {
    const nameBase = GENERATED_NAMES[(idx - 9) % GENERATED_NAMES.length];
    const addr = REGION_ADDRESSES[(idx - 9) % REGION_ADDRESSES.length];
    const avatar =
      CUSTOMER_AVATAR_POOL[(idx - 9) % CUSTOMER_AVATAR_POOL.length];

    const slug = nameBase
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.|\.$/g, "");
    const email =
      idx <= 32 ? `${slug}@gmail.com` : `${slug}${idx}@dsmocks-mail.com`;

    const orders = 2 + ((idx * 11) % 46);
    const spent = Number((orders * (148.5 + ((idx * 23) % 420))).toFixed(2));
    const isNew = idx % 4 === 0;
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const month = isNew ? "Dec" : monthNames[idx % 12];
    const day = String(1 + (idx % 20)).padStart(2, "0");

    rows.push({
      id: `cust-${String(idx).padStart(3, "0")}`,
      name: nameBase,
      email,
      location: addr.location,
      orders,
      spent,
      avatar,
      region: addr.region,
      isNew,
      joinedDate: `${month} ${day}, 2026`,
      phone: `${addr.phonePrefix}${String(1000 + idx).slice(-4)}`,
    });
  }

  return rows;
}

export const INITIAL_ADMIN_CUSTOMERS: readonly AdminCustomerRow[] =
  buildInitialCustomers();
