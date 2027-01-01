import { NextResponse } from "next/server";
import { getCloudflareEnv, getD1Drizzle } from "@/db";
import { mediaAssetsTable } from "@/db/schema";
import { requirePermission } from "@/lib/admin-auth";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export async function GET(request: Request) {
  const auth = await requirePermission(request, "products:write");
  if (!auth.ok) return auth.response;

  const cfEnv = await getCloudflareEnv();
  if (!cfEnv?.MEDIA_BUCKET) {
    return NextResponse.json(
      {
        available: false,
        objects: [],
        message:
          "R2 MEDIA_BUCKET binding is active when running via pnpm run dev:vinext or deployed on Cloudflare Workers.",
      },
      { status: 200 },
    );
  }

  const listed = await cfEnv.MEDIA_BUCKET.list({
    prefix: "products/",
    limit: 50,
  });

  return NextResponse.json({
    available: true,
    objects: listed.objects.map((obj) => ({
      key: obj.key,
      sizeBytes: obj.size,
      etag: obj.httpEtag,
      uploadedAt: obj.uploaded.toISOString(),
      url: `/api/media/${obj.key}`,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requirePermission(request, "products:write");
  if (!auth.ok) return auth.response;

  const cfEnv = await getCloudflareEnv();
  if (!cfEnv?.MEDIA_BUCKET) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "R2 MEDIA_BUCKET binding unavailable in plain Node dev. Run `pnpm run dev:vinext` to use local workerd R2 storage.",
      },
      { status: 503 },
    );
  }

  const formData = await request.formData();
  const entry = formData.get("file");
  const productIdRaw = formData.get("productId");

  if (!(entry instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Expected an image file under form field 'file'." },
      { status: 400 },
    );
  }

  if (!ALLOWED_IMAGE_TYPES.has(entry.type)) {
    return NextResponse.json(
      {
        ok: false,
        error: `Unsupported media type '${entry.type}'. Upload JPEG, PNG, WebP, AVIF, or GIF.`,
      },
      { status: 415 },
    );
  }

  if (entry.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Image exceeds the 10 MB upload limit." },
      { status: 413 },
    );
  }

  const sanitizedName = entry.name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const r2Key = `products/${crypto.randomUUID()}-${sanitizedName || "image.jpg"}`;
  const publicUrl = `/api/media/${r2Key}`;

  const buffer = await entry.arrayBuffer();
  await cfEnv.MEDIA_BUCKET.put(r2Key, buffer, {
    httpMetadata: {
      contentType: entry.type,
      cacheControl: "public, max-age=31536000, immutable",
    },
    customMetadata: {
      originalFilename: entry.name,
    },
  });

  // Track uploaded R2 object metadata inside Cloudflare D1
  const db = await getD1Drizzle();
  if (db) {
    await db.insert(mediaAssetsTable).values({
      r2Key,
      filename: entry.name,
      contentType: entry.type,
      sizeBytes: entry.size,
      publicUrl,
      productId: typeof productIdRaw === "string" ? productIdRaw : null,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      key: r2Key,
      url: publicUrl,
      filename: entry.name,
      contentType: entry.type,
      sizeBytes: entry.size,
    },
    { status: 201 },
  );
}
