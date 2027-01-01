import { NextResponse } from "next/server";
import { getD1Drizzle } from "@/db";
import { productsTable } from "@/db/schema";
import { requirePermission } from "@/lib/admin-auth";
import { recordAuditEvent } from "@/lib/server-audit-log";
import { listProductsFromServer } from "@/lib/server-product-store";
import { ensureUniqueProductSlug } from "@/lib/slug";

export async function GET() {
  const { source, products } = await listProductsFromServer();
  return NextResponse.json({
    available: true,
    source,
    products,
  });
}

export interface CreatePdpProductPayload {
  id?: string;
  slug?: string;
  sku?: string;
  title: string;
  category: string;
  badge?: "Hot" | "Sale" | null;
  price: number;
  compareAtPrice?: number | null;
  shortDescription?: string;
  primaryImageUrl: string;
  gallery?: readonly string[];
  colors?: readonly { name: string; hex: string; border?: boolean }[];
  sizes?: readonly string[];
  tags?: readonly string[];
  stock?: number;
  status?: string;
  visibility?: string;
  publishDate?: string | null;
  descriptionHeadline?: string;
  descriptionHtml?: string;
  craftHighlights?: readonly string[];
  detailsBullets?: readonly string[];
  sizeAndFitBullets?: readonly string[];
  careBullets?: readonly string[];
  beyondCompare?: {
    boutiquePrice: number;
    importPrice: number;
    couturePrice: number;
    freeShipping: boolean;
    returnWindowDays: number;
  };
  rating?: number;
  reviewCount?: number;
}

export async function POST(request: Request) {
  const auth = await requirePermission(request, "products:write");
  if (!auth.ok) return auth.response;

  const db = await getD1Drizzle();
  if (!db) {
    return NextResponse.json(
      {
        ok: false,
        persistedToD1: false,
        error:
          "D1 DB binding unavailable in plain Node dev. Run `pnpm run dev:vinext` for workerd D1 persistence.",
      },
      { status: 503 },
    );
  }

  const body = (await request.json()) as CreatePdpProductPayload;
  const cleanTitle = body.title?.trim();

  if (!cleanTitle) {
    return NextResponse.json(
      { ok: false, error: "Product title is required." },
      { status: 400 },
    );
  }

  const numericPrice = Number(body.price);
  if (Number.isNaN(numericPrice) || numericPrice <= 0) {
    return NextResponse.json(
      { ok: false, error: "A valid price greater than £0.00 is required." },
      { status: 400 },
    );
  }

  const { products: existingRows } = await listProductsFromServer();

  const takenSlugs = existingRows.map((row) => row.slug);

  const uniqueSlug = ensureUniqueProductSlug(
    body.slug?.trim() || cleanTitle,
    takenSlugs,
  );

  const takenSkus = new Set(
    existingRows.map((row) => row.sku.trim().toUpperCase()),
  );
  const catCode = (body.category || "DSM")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");

  let candidateSku =
    body.sku?.trim().toUpperCase() ||
    `DSM${String(existingRows.length + 20).padStart(3, "0")}95${catCode}`;
  let skuCounter = 2;
  while (takenSkus.has(candidateSku)) {
    candidateSku = `${candidateSku}-${skuCounter}`;
    skuCounter += 1;
  }

  const id = body.id?.trim() || `prod-${crypto.randomUUID()}`;
  const galleryList =
    body.gallery && body.gallery.length > 0
      ? body.gallery.filter((u) => typeof u === "string" && u.trim().length > 0).slice(0, 4)
      : [body.primaryImageUrl];

  const recordToInsert: typeof productsTable.$inferInsert = {
    id,
    slug: uniqueSlug,
    sku: candidateSku,
    title: cleanTitle,
    category: body.category.trim(),
    badge: body.badge ?? null,
    price: Number(numericPrice.toFixed(2)),
    compareAtPrice:
      typeof body.compareAtPrice === "number" && body.compareAtPrice > 0
        ? Number(body.compareAtPrice.toFixed(2))
        : Number((numericPrice * 1.35).toFixed(2)),
    shortDescription: body.shortDescription?.trim() ?? "",
    primaryImageUrl: body.primaryImageUrl || galleryList[0],
    galleryJson: JSON.stringify(galleryList),
    colorsJson: JSON.stringify(body.colors ?? []),
    sizesJson: JSON.stringify(
      body.sizes && body.sizes.length > 0
        ? body.sizes
        : ["S", "M", "L", "XL", "XXL", "XXXL"],
    ),
    tagsJson: JSON.stringify(body.tags ?? []),
    stock: typeof body.stock === "number" ? Math.max(0, body.stock) : 24,
    status: body.status ?? "Active",
    visibility: body.visibility ?? "Published",
    publishDate: body.publishDate ?? null,
    descriptionHeadline:
      body.descriptionHeadline?.trim() ||
      "Woven strip by strip on traditional northern handlooms.",
    descriptionHtml: body.descriptionHtml ?? "",
    craftHighlightsJson: JSON.stringify(body.craftHighlights ?? []),
    detailsBulletsJson: JSON.stringify(body.detailsBullets ?? []),
    sizeAndFitBulletsJson: JSON.stringify(body.sizeAndFitBullets ?? []),
    careBulletsJson: JSON.stringify(body.careBullets ?? []),
    beyondCompareJson: JSON.stringify(
      body.beyondCompare ?? {
        boutiquePrice: Math.round(numericPrice * 2.85),
        importPrice: Math.round(numericPrice * 5.6),
        couturePrice: Math.round(numericPrice * 8.4),
        freeShipping: true,
        returnWindowDays: 365,
      },
    ),
    rating: typeof body.rating === "number" ? body.rating : 4.8,
    reviewCount: typeof body.reviewCount === "number" ? body.reviewCount : 0,
  };

  await db.insert(productsTable).values(recordToInsert);
  await recordAuditEvent({
    actor: auth.user,
    action: "product.created",
    resource: "product",
    targetId: uniqueSlug,
    summary: `Created product "${cleanTitle}" (${candidateSku})`,
  });

  return NextResponse.json(
    {
      ok: true,
      persistedToD1: true,
      id,
      slug: uniqueSlug,
      sku: candidateSku,
      product: recordToInsert,
    },
    { status: 201 },
  );
}
