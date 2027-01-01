import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "dsmocks_session";

function applySecurityHeaders(response: NextResponse, isHttps: boolean) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self), payment=()",
  );
  if (isHttps) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  return response;
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isCrossOriginApiMutation(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith("/api/")) return false;
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return false;
  // Exempt server-to-server payment webhooks
  if (
    pathname.startsWith("/api/paystack/webhook") ||
    pathname.startsWith("/api/webhooks/")
  ) {
    return false;
  }

  const origin = request.headers.get("origin")?.trim();
  if (!origin) return false;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      request.nextUrl.host
    )
      .split(",")[0]
      .trim()
      .toLowerCase();
    return Boolean(originHost && requestHost && originHost !== requestHost);
  } catch {
    return true;
  }
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const proto = request.headers.get("x-forwarded-proto") || request.nextUrl.protocol;
  const isHttps = proto.startsWith("https");

  // Same-origin CSRF protection for mutating API endpoints
  if (isCrossOriginApiMutation(request)) {
    return applySecurityHeaders(
      NextResponse.json(
        { ok: false, error: "Cross-origin request blocked." },
        { status: 403 },
      ),
      isHttps,
    );
  }

  // Optimistic edge gate for /admin pages (full DB/role verification also runs in admin/layout.tsx)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const hasSessionCookie = Boolean(
      request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim(),
    );
    if (!hasSessionCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return applySecurityHeaders(NextResponse.redirect(loginUrl), isHttps);
    }
  }

  // Fast reject unauthenticated /api/admin/* calls before hitting D1
  // (Exempt /api/admin/team/invite because new team members accept invites before signing in)
  if (
    pathname.startsWith("/api/admin/") &&
    !pathname.startsWith("/api/admin/team/invite")
  ) {
    const hasSessionCookie = Boolean(
      request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim(),
    );
    if (!hasSessionCookie) {
      return applySecurityHeaders(
        NextResponse.json(
          { ok: false, error: "Authentication required." },
          { status: 401 },
        ),
        isHttps,
      );
    }
  }

  return applySecurityHeaders(NextResponse.next(), isHttps);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|icons/|imgs/).*)",
  ],
};
