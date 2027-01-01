import type { Metadata } from "next";
import { ShopCatalog } from "@/components/shop-catalog";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/data/products";

export const metadata: Metadata = {
  title: "Shop Collection",
  description:
    "Browse authentic handwoven Ghanaian smocks, batakari, strip-weave dresses, handloom bags, and kufi caps with nationwide delivery across Ghana.",
  alternates: {
    canonical: "/shop",
  },
  openGraph: {
    title: "Shop Collection | D smocks",
    description:
      "Browse authentic handwoven Ghanaian smocks, batakari, strip-weave dresses, handloom bags, and kufi caps.",
    url: "/shop",
  },
};

function resolveCategoryParam(raw: string | undefined): ProductCategory | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();

  if (normalized === "women" || normalized === "woman") {
    return "Women's Atelier";
  }
  if (normalized === "men" || normalized === "man") {
    return "Men's Smocks";
  }
  if (
    normalized === "children" ||
    normalized === "child" ||
    normalized === "kids"
  ) {
    return "Children & Family";
  }

  const exact = PRODUCT_CATEGORIES.find(
    (category) => category.toLowerCase() === normalized,
  );
  return exact ?? null;
}

interface ShopPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const initialCategory = resolveCategoryParam(params.category);

  return (
    <main className="flex flex-1 flex-col">
      <ShopCatalog
        key={initialCategory ?? "all"}
        initialCategory={initialCategory}
      />
    </main>
  );
}
