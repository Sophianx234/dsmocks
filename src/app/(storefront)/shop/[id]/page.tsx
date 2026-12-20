import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailsView } from "@/components/product-details-view";
import { CATALOG_PRODUCTS } from "@/data/products";

export function generateStaticParams() {
  return CATALOG_PRODUCTS.map((product) => ({
    id: product.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = CATALOG_PRODUCTS.find((item) => item.id === id);

  if (!product) {
    return {
      title: "Product Not Found | D smocks",
    };
  }

  return {
    title: `${product.title} | D smocks`,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = CATALOG_PRODUCTS.find((item) => item.id === id);

  if (!product) {
    notFound();
  }

  return (
    <main className="flex flex-1 flex-col">
      <ProductDetailsView key={product.id} product={product} />
    </main>
  );
}
