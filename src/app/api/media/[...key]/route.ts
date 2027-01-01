import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCloudflareEnv, getD1Drizzle } from "@/db";
import { mediaAssetsTable } from "@/db/schema";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import { getSessionWithUser } from "@/lib/server-auth-store";

interface RouteContext {
  params: Promise<{ key: string[] }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const { key } = await context.params;
  const r2Key = key.join("/");

  const cfEnv = await getCloudflareEnv();
  if (!cfEnv?.MEDIA_BUCKET) {
    return NextResponse.json(
      { error: "R2 MEDIA_BUCKET binding is not active in this runtime." },
      { status: 503 },
    );
  }

  const object = await cfEnv.MEDIA_BUCKET.get(r2Key);
  if (!object) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  const headers = new Headers();
  headers.set(
    "Content-Type",
    object.httpMetadata?.contentType ?? "application/octet-stream",
  );
  headers.set(
    "Cache-Control",
    object.httpMetadata?.cacheControl ?? "public, max-age=31536000, immutable",
  );
  headers.set("ETag", object.httpEtag);

  return new Response(object.body as unknown as BodyInit, {
    status: 200,
    headers,
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const token = readSessionTokenFromRequest(request);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 },
    );
  }

  const sessionData = await getSessionWithUser(token);
  if (!sessionData || sessionData.user.role === "customer") {
    return NextResponse.json(
      { ok: false, error: "Admin access required." },
      { status: 403 },
    );
  }

  const { key } = await context.params;
  const r2Key = key.join("/");

  const cfEnv = await getCloudflareEnv();
  if (!cfEnv?.MEDIA_BUCKET) {
    return NextResponse.json(
      { error: "R2 MEDIA_BUCKET binding is not active in this runtime." },
      { status: 503 },
    );
  }

  await cfEnv.MEDIA_BUCKET.delete(r2Key);

  const db = await getD1Drizzle();
  if (db) {
    await db
      .delete(mediaAssetsTable)
      .where(eq(mediaAssetsTable.r2Key, r2Key));
  }

  return NextResponse.json({ ok: true, deletedKey: r2Key });
}
