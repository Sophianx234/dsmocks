import { generateProductSlug } from "@/lib/slug";

export type FilterTab = "Best Seller" | "New Arrivals" | "Most Popular";

export type StandardSize = "S" | "M" | "L" | "XL" | "XXL";

export type DetailSizeCode = "S" | "M" | "L" | "XL" | "XXL" | "XXXL";

export type ProductCategory =
  | "Men's Smocks"
  | "Women's Atelier"
  | "Children & Family"
  | "Handloom Bags"
  | "Footwear"
  | "Kufi Caps"
  | "Gift Sets";

export type ProductColorName =
  | "Indigo"
  | "Cobalt Blue"
  | "Natural Ecru"
  | "Ochre & Gold"
  | "Terracotta"
  | "Charcoal";

export interface ProductSwatch {
  name: string;
  hex: string;
}

export interface ProductDetailColorOption {
  name: string;
  hex: string;
  border?: boolean;
}

export interface BeyondCompareConfig {
  boutiquePrice: number;
  importPrice: number;
  couturePrice: number;
  freeShipping: boolean;
  returnWindowDays: number;
}

export interface ProductItem {
  id: string;
  slug?: string;
  sku?: string;
  title: string;
  image: string;
  gallery?: readonly string[];
  badge?: "Hot" | "Sale";
  rating: 1 | 2 | 3 | 4 | 5;
  reviewScore?: number;
  reviewCount?: number;
  price: string;
  numericPrice: number;
  originalPrice?: string;
  swatches?: readonly ProductSwatch[];
  detailColors?: readonly ProductDetailColorOption[];
  detailSizes?: readonly DetailSizeCode[];
  tags?: readonly string[];
  stock?: number;
  tabs: readonly FilterTab[];
  category: ProductCategory;
  sizes: readonly StandardSize[];
  colors: readonly ProductColorName[];
  description: string;
  descriptionHeadline?: string;
  descriptionHtml?: string;
  craftHighlights?: readonly string[];
  detailsBullets?: readonly string[];
  sizeAndFitBullets?: readonly string[];
  careBullets?: readonly string[];
  beyondCompare?: BeyondCompareConfig;
  popularity: number;
  arrivalOrder: number;
}

export function getProductHrefSlug(
  product: Pick<ProductItem, "id" | "title" | "slug">,
): string {
  return product.slug?.trim() || generateProductSlug(product.title);
}

export const STANDARD_SIZES: readonly StandardSize[] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
];

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = [
  "Men's Smocks",
  "Women's Atelier",
  "Handloom Bags",
  "Kufi Caps",
  "Children & Family",
  "Footwear",
  "Gift Sets",
];

export const PRODUCT_COLORS: readonly {
  name: ProductColorName;
  hex: string;
}[] = [
  { name: "Indigo", hex: "#284163" },
  { name: "Cobalt Blue", hex: "#0656be" },
  { name: "Natural Ecru", hex: "#DDD3C2" },
  { name: "Ochre & Gold", hex: "#C88A2E" },
  { name: "Terracotta", hex: "#B55236" },
  { name: "Charcoal", hex: "#2B3038" },
];

export const CATALOG_PRODUCTS: readonly ProductItem[] = [
  {
    id: "p-1",
    title: "Ochre Strip Playsuit",
    image: "/imgs/products/p-1.jpg",
    badge: "Hot",
    rating: 4,
    price: "£97.99",
    numericPrice: 97.99,
    tabs: ["Best Seller", "Most Popular"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L"],
    colors: ["Ochre & Gold", "Indigo"],
    description:
      "Tailored short-sleeve playsuit crafted from breathable strip-woven cotton in muted olive, ochre, and indigo.",
    popularity: 96,
    arrivalOrder: 4,
  },
  {
    id: "p-2",
    title: "Embroidered Ecru Smock",
    image: "/imgs/products/p-2.jpg",
    rating: 4,
    price: "£56.89",
    numericPrice: 56.89,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Natural Ecru"],
    description:
      "Unbleached raw cotton open smock jacket finished with tonal hand-worked chest and cuff embroidery.",
    popularity: 88,
    arrivalOrder: 1,
  },
  {
    id: "p-3",
    title: "Midnight Woven Batakari",
    image: "/imgs/products/p-3.jpg",
    rating: 5,
    price: "£77.98",
    numericPrice: 77.98,
    tabs: ["Best Seller", "Most Popular", "New Arrivals"],
    category: "Men's Smocks",
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Indigo", "Charcoal"],
    description:
      "Structured heavyweight northern batakari tunic loomed in deep midnight indigo with reinforced seam piping.",
    popularity: 99,
    arrivalOrder: 2,
  },
  {
    id: "p-4",
    title: "Wrap Neck Indigo Dress",
    image: "/imgs/products/p-4.jpg",
    badge: "Sale",
    rating: 4,
    originalPrice: "£77.90",
    price: "£59.90",
    numericPrice: 59.9,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L"],
    colors: ["Indigo", "Charcoal"],
    description:
      "Sculpted V-neck wrap dress cut from fine charcoal-indigo and ivory hand-loomed cotton strips.",
    popularity: 91,
    arrivalOrder: 5,
  },
  {
    id: "p-5",
    title: "Handloom Strip Tote Bag",
    image: "/imgs/products/p-5.jpg",
    rating: 5,
    price: "£79.90 – £89.90",
    numericPrice: 79.9,
    swatches: [
      { name: "Slate Indigo", hex: "#46586e" },
      { name: "Warm Sand", hex: "#d8a696" },
    ],
    tabs: ["Best Seller", "Most Popular"],
    category: "Handloom Bags",
    sizes: ["M", "L"],
    colors: ["Natural Ecru", "Indigo"],
    description:
      "Structured everyday carryall pairing full-grain sand leather with a center panel of hand-loomed ecru cotton.",
    popularity: 97,
    arrivalOrder: 8,
  },
  {
    id: "p-6",
    title: "Ochre Cropped Loom Jacket",
    image: "/imgs/products/p-6.jpg",
    rating: 5,
    price: "£179.90",
    numericPrice: 179.9,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Ochre & Gold", "Natural Ecru"],
    description:
      "Boxy cropped outer jacket tailored in warm camel-ochre handwoven cotton cloth for effortless layering.",
    popularity: 94,
    arrivalOrder: 3,
  },
  {
    id: "p-7",
    title: "Cobalt Embroidered Blouse",
    image: "/imgs/products/p-7.jpg",
    badge: "Hot",
    rating: 4,
    price: "£95.90",
    numericPrice: 95.9,
    tabs: ["Best Seller", "Most Popular", "New Arrivals"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Cobalt Blue", "Natural Ecru"],
    description:
      "Statement royal cobalt fugu blouse crowned with geometric ivory diamond stitching along the neckline.",
    popularity: 95,
    arrivalOrder: 6,
  },
  {
    id: "p-8",
    title: "Terracotta Woven Knot Bag",
    image: "/imgs/products/p-8.jpg",
    rating: 4,
    price: "£59.90",
    numericPrice: 59.9,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Handloom Bags",
    sizes: ["S", "M"],
    colors: ["Terracotta"],
    description:
      "Softly slouched knotted-handle pouch crafted in supple terracotta saddle leather with woven trim.",
    popularity: 86,
    arrivalOrder: 7,
  },
  {
    id: "p-9",
    title: "Indigo Woven Block Loafer",
    image: "/imgs/products/p-9.jpg",
    rating: 3,
    price: "£56.90",
    numericPrice: 56.9,
    tabs: ["Best Seller", "Most Popular"],
    category: "Footwear",
    sizes: ["M", "L", "XL"],
    colors: ["Indigo", "Charcoal"],
    description:
      "Artisan low stacked-wood-heel loafer upholstered in dense charcoal-indigo strip-woven cotton.",
    popularity: 82,
    arrivalOrder: 12,
  },
  {
    id: "p-10",
    title: "Cropped Indigo Jumpsuit",
    image: "/imgs/products/p-10.jpg",
    rating: 3,
    price: "£89.59",
    numericPrice: 89.59,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Women's Atelier",
    sizes: ["S", "M", "L"],
    colors: ["Indigo"],
    description:
      "Relaxed wide-leg cropped jumpsuit in medium slate-indigo hand-spun cotton that softens with every wear.",
    popularity: 84,
    arrivalOrder: 9,
  },
  {
    id: "p-11",
    title: "Structured Indigo Kufi Cap",
    image: "/imgs/products/p-11.jpg",
    rating: 5,
    price: "£29.90",
    numericPrice: 29.9,
    tabs: ["Best Seller", "Most Popular"],
    category: "Kufi Caps",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Indigo", "Natural Ecru"],
    description:
      "Traditional foldable northern crown cap loomed in crisp alternating indigo and natural ivory stripes.",
    popularity: 98,
    arrivalOrder: 11,
  },
  {
    id: "p-12",
    title: "Folded Indigo Strip Tunic",
    image: "/imgs/products/p-12.jpg",
    badge: "Sale",
    rating: 4,
    price: "£59.90 – £77.90",
    numericPrice: 59.9,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Gift Sets",
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Cobalt Blue", "Indigo"],
    description:
      "Classic cobalt-and-ivory flared northern fugu tunic with hand-embroidered slotted collar, boxed for gifting.",
    popularity: 90,
    arrivalOrder: 10,
  },
  {
    id: "p-13",
    title: "Indigo Weave Backpack",
    image: "/imgs/products/p-13.jpg",
    rating: 4,
    price: "£69.90",
    numericPrice: 69.9,
    tabs: ["Best Seller", "Most Popular"],
    category: "Handloom Bags",
    sizes: ["M", "L"],
    colors: ["Indigo", "Ochre & Gold"],
    description:
      "Everyday rucksack built from heavy indigo fugu cloth reinforced with a vegetable-tanned saddle leather base.",
    popularity: 89,
    arrivalOrder: 13,
  },
  {
    id: "p-14",
    title: "Stripe Textured Fugu Tee",
    image: "/imgs/products/p-14.jpg",
    rating: 4,
    price: "£39.90",
    numericPrice: 39.9,
    tabs: ["Best Seller", "Most Popular", "New Arrivals"],
    category: "Men's Smocks",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Indigo"],
    description:
      "Minimalist short-sleeve pullover shirt cut from lightweight breathable dark navy hand-loomed cotton.",
    popularity: 92,
    arrivalOrder: 14,
  },
  {
    id: "p-15",
    title: "Charcoal Loom Top & Skirt",
    image: "/imgs/products/p-15.jpg",
    badge: "Sale",
    rating: 4,
    originalPrice: "£79.90",
    price: "£49.90",
    numericPrice: 49.9,
    tabs: ["Best Seller", "Most Popular"],
    category: "Children & Family",
    sizes: ["S", "M", "L"],
    colors: ["Charcoal", "Terracotta"],
    description:
      "Textured charcoal hand-loomed cotton top paired with a crisp crimson-terracotta A-line wrap skirt.",
    popularity: 87,
    arrivalOrder: 15,
  },
  {
    id: "p-16",
    title: "Ceremonial Cobalt Fugu",
    image: "/imgs/products/p-7.jpg",
    badge: "Hot",
    rating: 5,
    price: "£124.00",
    numericPrice: 124.0,
    tabs: ["Best Seller", "New Arrivals", "Most Popular"],
    category: "Men's Smocks",
    sizes: ["L", "XL", "XXL"],
    colors: ["Cobalt Blue"],
    description:
      "Full-volume ceremonial northern smock woven in saturated royal cobalt cotton with heavy chest embroidery.",
    popularity: 93,
    arrivalOrder: 16,
  },
  {
    id: "p-17",
    title: "Junior Heritage Strip Smock",
    image: "/imgs/products/p-14.jpg",
    rating: 5,
    price: "£44.00",
    numericPrice: 44.0,
    tabs: ["Best Seller", "New Arrivals"],
    category: "Children & Family",
    sizes: ["S", "M"],
    colors: ["Indigo", "Natural Ecru"],
    description:
      "Softened handwoven cotton smock proportioned for young wearers and family celebrations.",
    popularity: 85,
    arrivalOrder: 17,
  },
  {
    id: "p-18",
    title: "Northern Heritage Crown Cap",
    image: "/imgs/products/p-11.jpg",
    rating: 5,
    price: "£34.90",
    numericPrice: 34.9,
    tabs: ["Best Seller", "Most Popular"],
    category: "Kufi Caps",
    sizes: ["M", "L", "XL"],
    colors: ["Indigo", "Charcoal"],
    description:
      "Hand-stitched multi-panel woven cap designed to pair effortlessly with classic or modern batakari.",
    popularity: 91,
    arrivalOrder: 18,
  },
  {
    id: "p-19",
    title: "Sovereign Loom Coat",
    image: "/imgs/products/p-3.jpg",
    badge: "Sale",
    rating: 5,
    originalPrice: "£148.00",
    price: "£118.00",
    numericPrice: 118.0,
    tabs: ["Best Seller", "New Arrivals", "Most Popular"],
    category: "Men's Smocks",
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Charcoal", "Indigo"],
    description:
      "Architectural longline batakari coat woven on traditional narrow strip looms in deep charcoal indigo.",
    popularity: 95,
    arrivalOrder: 19,
  },
] as const;

export const MIN_CATALOG_PRICE = 25;
export const MAX_CATALOG_PRICE = 185;
