import { NextResponse } from "next/server";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const BUCKETS = new Map<string, RateLimitBucket>();

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function pruneExpired(now: number) {
  if (BUCKETS.size < 500) return;
  for (const [key, bucket] of BUCKETS) {
    if (now > bucket.resetAt) {
      BUCKETS.delete(key);
    }
  }
}

export interface RateLimitOptions {
  /** Logical identifier for the endpoint, e.g. "auth:login" */
  key: string;
  /** Maximum requests allowed within `windowMs` */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

/**
 * Lightweight sliding-window rate limiter compatible with Cloudflare Workers and Node.
 * Returns a 429 NextResponse when the caller exceeds the limit, or `null` when allowed.
 */
export function checkRateLimit(
  request: Request,
  options: RateLimitOptions,
): NextResponse | null {
  const now = Date.now();
  pruneExpired(now);

  const ip = getClientIp(request);
  const bucketKey = `${options.key}:${ip}`;
  const existing = BUCKETS.get(bucketKey);

  if (!existing || now > existing.resetAt) {
    BUCKETS.set(bucketKey, { count: 1, resetAt: now + options.windowMs });
    return null;
  }

  existing.count += 1;
  if (existing.count > options.limit) {
    const retryAfterSec = Math.max(
      1,
      Math.ceil((existing.resetAt - now) / 1000),
    );
    return NextResponse.json(
      {
        ok: false,
        error: `Too many attempts. Please wait ${retryAfterSec} seconds and try again.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSec),
        },
      },
    );
  }

  return null;
}
