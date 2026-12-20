import { CATALOG_PRODUCTS, type ProductItem } from "@/data/products";

export type DetailSize = "S" | "M" | "L" | "XL" | "XXL" | "XXXL";

export const DETAIL_SIZES: readonly DetailSize[] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
];

export interface DetailColorOption {
  name: string;
  hex: string;
  border?: boolean;
}

export const DETAIL_COLOR_OPTIONS: readonly DetailColorOption[] = [
  { name: "Indigo", hex: "#284163" },
  { name: "Natural Ecru", hex: "#EFECE6", border: true },
  { name: "Forest Loom", hex: "#137A4B" },
  { name: "Terracotta", hex: "#B91C22" },
  { name: "Cobalt Blue", hex: "#0656BE" },
];

export interface TextReviewItem {
  id: string;
  author: string;
  initials: string;
  verified: boolean;
  dateLabel: string;
  monthsAgo: number;
  title: string;
  body: string;
  rating: 4 | 5;
  scoreLabel: string;
}

export const PRODUCT_TEXT_REVIEWS: readonly TextReviewItem[] = [
  {
    id: "rev-1",
    author: "Kwame Mensah",
    initials: "KM",
    verified: true,
    dateLabel: "1 month ago",
    monthsAgo: 1,
    title: "Exceptional strip-weave weight and clean tailoring",
    body: "Picked this up for a family ceremony and the hand-loomed cotton exceeded every expectation. You can feel the weight and authenticity of the narrow loom strips immediately, yet it breathes comfortably throughout the day. Neckline embroidery is tight, symmetrical, and sits flat without pulling.",
    rating: 5,
    scoreLabel: "5.0",
  },
  {
    id: "rev-2",
    author: "Ama Osei-Bonsu",
    initials: "AO",
    verified: true,
    dateLabel: "2 months ago",
    monthsAgo: 2,
    title: "Flattering cut that honors traditional northern craft",
    body: "Most woven pieces can feel boxy through the shoulders, but D smocks nailed the modern proportion here. The indigo dye has deep richness without transferring onto lighter layers, and the stitching along every joined strip feels built to last for years.",
    rating: 5,
    scoreLabel: "5.0",
  },
  {
    id: "rev-3",
    author: "Daniel Boateng",
    initials: "DB",
    verified: true,
    dateLabel: "2 months ago",
    monthsAgo: 2,
    title: "True to the size guide and arrived neatly pressed",
    body: "Checked the chest measurements in the size guide before ordering an XL and the fit across the shoulders is spot-on. Wore it straight out of the box after a light steam and received compliments all evening.",
    rating: 5,
    scoreLabel: "5.0",
  },
  {
    id: "rev-4",
    author: "Efua Asante",
    initials: "EA",
    verified: true,
    dateLabel: "3 months ago",
    monthsAgo: 3,
    title: "Authentic hand-spun texture with refined finishing",
    body: "Ordered as an anniversary gift and was impressed by the seam finishing inside and out. The cotton softens nicely after the first wear while holding its structured silhouette. Slightly heavier than machine-woven fabric in the best way possible.",
    rating: 4,
    scoreLabel: "4.0",
  },
  {
    id: "rev-5",
    author: "Kojo Tetteh",
    initials: "KT",
    verified: true,
    dateLabel: "4 months ago",
    monthsAgo: 4,
    title: "Standout cobalt and indigo depth in natural daylight",
    body: "Photos hardly capture the dimensional texture of the handwoven strips in person. Pairs effortlessly with tailored trousers or dressed down on weekends. Will definitely be adding another colorway.",
    rating: 5,
    scoreLabel: "5.0",
  },
  {
    id: "rev-6",
    author: "Abena Owusu",
    initials: "AW",
    verified: true,
    dateLabel: "5 months ago",
    monthsAgo: 5,
    title: "Thoughtful craftsmanship down to every seam",
    body: "From packaging to the geometric collar embroidery, everything feels considered and genuine. Delivery was prompt and customer support answered my sizing question within minutes.",
    rating: 5,
    scoreLabel: "5.0",
  },
];

export const RATING_DISTRIBUTION = [
  { stars: 5, percent: 84 },
  { stars: 4, percent: 34 },
  { stars: 3, percent: 14 },
  { stars: 2, percent: 8 },
  { stars: 1, percent: 3 },
] as const;

export function getProductGallery(product: ProductItem): string[] {
  const sameCategory = CATALOG_PRODUCTS.filter(
    (item) => item.category === product.category && item.id !== product.id,
  ).map((item) => item.image);

  const otherItems = CATALOG_PRODUCTS.filter(
    (item) => item.category !== product.category && item.id !== product.id,
  ).map((item) => item.image);

  const uniqueExtras: string[] = [];
  for (const img of [...sameCategory, ...otherItems]) {
    if (img !== product.image && !uniqueExtras.includes(img)) {
      uniqueExtras.push(img);
    }
    if (uniqueExtras.length === 3) break;
  }

  return [product.image, ...uniqueExtras];
}

export function getProductSku(product: ProductItem): string {
  const num = product.id.replace("p-", "").padStart(3, "0");
  const catCode = product.category.slice(0, 3).toUpperCase();
  return `DSM${num}95${catCode}`;
}

export function getCompareAtPrice(product: ProductItem): string {
  if (product.originalPrice) return product.originalPrice;
  const compare = (product.numericPrice * 1.35).toFixed(2);
  return `£${compare}`;
}

export function getActiveUnitPriceLabel(product: ProductItem): string {
  return `£${product.numericPrice.toFixed(2)}`;
}
