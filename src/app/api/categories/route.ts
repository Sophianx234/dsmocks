import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/admin-auth";
import {
  addCategoryOnServer,
  deleteCategoryOnServer,
  listCategoriesFromServer,
  renameCategoryOnServer,
} from "@/lib/server-categories-store";

async function requireAdmin(request: Request) {
  const auth = await requirePermission(request, "categories:write");
  return auth.ok ? null : auth.response;
}

export async function GET() {
  const result = await listCategoriesFromServer();
  return NextResponse.json({
    ok: true,
    ...result,
  });
}

export async function POST(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  let body: { name?: string } = {};
  try {
    body = (await request.json()) as { name?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const result = await addCategoryOnServer(body.name || "");
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }
  return NextResponse.json(result, { status: 201 });
}

export async function PATCH(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  let body: { oldName?: string; newName?: string } = {};
  try {
    body = (await request.json()) as { oldName?: string; newName?: string };
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const result = await renameCategoryOnServer(
    body.oldName || "",
    body.newName || "",
  );
  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }
  return NextResponse.json(result);
}

export async function DELETE(request: Request) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  const url = new URL(request.url);
  let name = url.searchParams.get("name")?.trim() || "";
  if (!name) {
    try {
      const body = (await request.json()) as { name?: string };
      name = body.name?.trim() || "";
    } catch {
      // Ignore empty body
    }
  }

  const result = await deleteCategoryOnServer(name);
  if (!result.ok) {
    return NextResponse.json(result, { status: result.status || 400 });
  }
  return NextResponse.json(result);
}
