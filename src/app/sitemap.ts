import type { MetadataRoute } from "next";
import { CATALOG_PRODUCTS, getProductHrefSlug } from "@/data/products";
import { absoluteUrl } from "@/lib/seo";
import { listProductsFromServer } from "@/lib/server-product-store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: absoluteUrl("/shop"),
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/about"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/delivery-returns"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/faqs"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/contact"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/refund-policy"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: absoluteUrl("/terms"),
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const productSlugs = new Set<string>();
  const productEntries: MetadataRoute.Sitemap = [];

  try {
    const { products } = await listProductsFromServer();
    for (const product of products) {
      if (product.status === "Non Active" || product.visibility === "Hidden") {
        continue;
      }
      const slug = product.slug?.trim() || product.id;
      if (!slug || productSlugs.has(slug)) continue;
      productSlugs.add(slug);
      productEntries.push({
        url: absoluteUrl(`/shop/${encodeURIComponent(slug)}`),
        lastModified: product.updatedAt ? new Date(product.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    // Fall back to static catalog if database is unavailable at build time
  }

  if (productEntries.length === 0) {
    for (const product of CATALOG_PRODUCTS) {
      const slug = getProductHrefSlug(product);
      if (productSlugs.has(slug)) continue;
      productSlugs.add(slug);
      productEntries.push({
        url: absoluteUrl(`/shop/${encodeURIComponent(slug)}`),
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return [...staticRoutes, ...productEntries];
}
