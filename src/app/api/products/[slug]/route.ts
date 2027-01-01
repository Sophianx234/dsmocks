import { eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import type { CreatePdpProductPayload } from "@/app/api/products/route";
import { CATALOG_PRODUCTS } from "@/data/products";
import { getD1Drizzle } from "@/db";
import { productsTable } from "@/db/schema";
import { requirePermission } from "@/lib/admin-auth";
import { recordAuditEvent } from "@/lib/server-audit-log";
import {
  deleteProductOnServer,
  getProductBySlugOrIdFromServer,
  updateProductOnServer,
} from "@/lib/server-product-store";
import { ensureUniqueProductSlug, generateProductSlug } from "@/lib/slug";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug).trim();
  const row = await getProductBySlugOrIdFromServer(decoded);

  if (!row) {
    return NextResponse.json(
      { available: true, product: null },
      { status: 404 },
    );
  }

  return NextResponse.json({
    available: true,
    product: row,
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requirePermission(request, "products:write");
  if (!auth.ok) return auth.response;

  const { slug } = await params;
  const decoded = decodeURIComponent(slug).trim();

  let body: { status?: string; stock?: number; price?: number } = {};
  try {
    body = (await request.json()) as {
      status?: string;
      stock?: number;
      price?: number;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const patch: Partial<typeof productsTable.$inferSelect> = {};
  if (body.status === "Active" || body.status === "Non Active") {
    patch.status = body.status;
  }
  if (typeof body.stock === "number" && Number.isFinite(body.stock)) {
    patch.stock = Math.max(0, Math.round(body.stock));
  }
  if (typeof body.price === "number" && Number.isFinite(body.price) && body.price > 0) {
    patch.price = Number(body.price.toFixed(2));
  }

  const { source, product } = await updateProductOnServer(decoded, patch);
  if (!product) {
    return NextResponse.json(
      { ok: false, error: "Product not found." },
      { status: 404 },
    );
  }

  const changedFields = Object.keys(patch).join(", ") || "details";
  await recordAuditEvent({
    actor: auth.user,
    action: "product.updated",
    resource: "product",
    targetId: decoded,
    summary: `Updated product "${product.title}" (${changedFields})`,
  });

  return NextResponse.json({ ok: true, source, product });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requirePermission(request, "products:delete");
  if (!auth.ok) return auth.response;

  const { slug } = await params;
  const decoded = decodeURIComponent(slug).trim();
  const result = await deleteProductOnServer(decoded);
  if (result.ok) {
    await recordAuditEvent({
      actor: auth.user,
      action: "product.deleted",
      resource: "product",
      targetId: decoded,
      summary: `Deleted product "${decoded}"`,
    });
  }

  return NextResponse.json({
    ok: result.ok,
    source: result.source,
    slug: decoded,
  });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const auth = await requirePermission(request, "products:write");
  if (!auth.ok) return auth.response;

  const { slug: targetParam } = await params;
  const decodedTarget = decodeURIComponent(targetParam).trim();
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

  const body = (await request.json()) as CreatePdpProductPayload & {
    originalId?: string;
    originalSlug?: string;
    originalSku?: string;
  };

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

  // Locate existing D1 record if already stored in D1
  const existingMatches = await db
    .select()
    .from(productsTable)
    .where(
      or(
        eq(productsTable.slug, decodedTarget.toLowerCase()),
        eq(productsTable.id, decodedTarget),
        eq(productsTable.sku, decodedTarget.toUpperCase()),
        ...(body.originalId ? [eq(productsTable.id, body.originalId)] : []),
        ...(body.originalSlug
          ? [eq(productsTable.slug, body.originalSlug.toLowerCase())]
          : []),
      ),
    )
    .limit(1);

  const existingRow = existingMatches[0] ?? null;

  // Gather all other slugs (excluding the product currently being edited)
  const allD1Rows = await db
    .select({
      id: productsTable.id,
      slug: productsTable.slug,
      sku: productsTable.sku,
    })
    .from(productsTable);

  const currentOwnSlug = (
    existingRow?.slug ||
    body.originalSlug ||
    decodedTarget
  )
    .trim()
    .toLowerCase();

  const otherSlugs = [
    ...CATALOG_PRODUCTS.map((item) => generateProductSlug(item.title)).filter(
      (s) => s !== currentOwnSlug,
    ),
    ...allD1Rows
      .filter((r) => !existingRow || r.id !== existingRow.id)
      .map((r) => r.slug.toLowerCase()),
  ];

  const uniqueSlug = ensureUniqueProductSlug(
    body.slug?.trim() || cleanTitle,
    otherSlugs,
  );

  const otherSkus = new Set(
    allD1Rows
      .filter((r) => !existingRow || r.id !== existingRow.id)
      .map((r) => r.sku.trim().toUpperCase()),
  );

  const catCode = (body.category || "DSM")
    .replace(/[^a-zA-Z]/g, "")
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, "X");

  let candidateSku =
    body.sku?.trim().toUpperCase() ||
    existingRow?.sku ||
    `DSM${String(allD1Rows.length + 20).padStart(3, "0")}95${catCode}`;
  let skuSuffix = 2;
  while (otherSkus.has(candidateSku)) {
    candidateSku = `${candidateSku}-${skuSuffix}`;
    skuSuffix += 1;
  }

  const finalId =
    existingRow?.id ||
    body.id?.trim() ||
    body.originalId?.trim() ||
    `prod-${crypto.randomUUID()}`;

  const galleryList =
    body.gallery && body.gallery.length > 0
      ? body.gallery.filter((u) => typeof u === "string" && u.trim().length > 0).slice(0, 4)
      : [body.primaryImageUrl];

  const nowIso = new Date().toISOString();

  const sharedValues = {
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
    updatedAt: nowIso,
  };

  if (existingRow) {
    await db
      .update(productsTable)
      .set(sharedValues)
      .where(eq(productsTable.id, existingRow.id));
  } else {
    await db.insert(productsTable).values({
      id: finalId,
      ...sharedValues,
      rating: typeof body.rating === "number" ? body.rating : 4.8,
      reviewCount: typeof body.reviewCount === "number" ? body.reviewCount : 0,
    });
  }

  await recordAuditEvent({
    actor: auth.user,
    action: existingRow ? "product.updated" : "product.created",
    resource: "product",
    targetId: uniqueSlug,
    summary: `${existingRow ? "Updated" : "Saved"} product "${cleanTitle}" (${candidateSku})`,
  });

  return NextResponse.json({
    ok: true,
    persistedToD1: true,
    id: finalId,
    slug: uniqueSlug,
    sku: candidateSku,
  });
}
