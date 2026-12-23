import { NextResponse } from "next/server";
import { readSessionTokenFromRequest } from "@/lib/auth-crypto";
import { getSessionWithUser } from "@/lib/server-auth-store";
import {
  getUserCart,
  mergeCartItems,
  sanitizeCartItems,
  saveUserCart,
} from "@/lib/server-cart-store";

async function resolveAuthenticatedUserId(
  request: Request,
): Promise<string | null> {
  const token = readSessionTokenFromRequest(request);
  if (!token) return null;

  const sessionData = await getSessionWithUser(token);
  if (!sessionData) return null;

  return sessionData.user.id;
}

export async function GET(request: Request) {
  const userId = await resolveAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json(
      { authenticated: false, items: null },
      { status: 401 },
    );
  }

  const stored = await getUserCart(userId);
  return NextResponse.json({
    authenticated: true,
    items: stored ? stored.items : null,
    updatedAt: stored ? stored.updatedAt : null,
  });
}

export async function PUT(request: Request) {
  const userId = await resolveAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json(
      { authenticated: false, error: "Sign in to sync your cart." },
      { status: 401 },
    );
  }

  let body: { items?: unknown } = {};
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const saved = await saveUserCart(userId, body.items ?? []);
  return NextResponse.json({
    authenticated: true,
    items: saved.items,
    updatedAt: saved.updatedAt,
  });
}

export async function POST(request: Request) {
  const userId = await resolveAuthenticatedUserId(request);
  if (!userId) {
    return NextResponse.json(
      { authenticated: false, error: "Sign in to sync your cart." },
      { status: 401 },
    );
  }

  let body: { items?: unknown } = {};
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const localItems = sanitizeCartItems(body.items ?? []);
  const existing = await getUserCart(userId);
  const merged = existing
    ? mergeCartItems(existing.items, localItems)
    : localItems;
  const saved = await saveUserCart(userId, merged);

  return NextResponse.json({
    authenticated: true,
    items: saved.items,
    updatedAt: saved.updatedAt,
  });
}
