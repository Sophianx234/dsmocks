export type AppRole =
  | "admin"
  | "store_manager"
  | "fulfillment_staff"
  | "support"
  | "customer";

export type Permission =
  | "admin:access"
  | "orders:read"
  | "orders:update"
  | "orders:delete"
  | "products:write"
  | "products:delete"
  | "categories:write"
  | "customers:read"
  | "customers:delete"
  | "payments:read"
  | "delivery:write"
  | "team:manage"
  | "audit:read";

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "Admin",
  store_manager: "Store Manager",
  fulfillment_staff: "Fulfillment Staff",
  support: "Support",
  customer: "Customer",
};

export const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  admin: [
    "admin:access",
    "orders:read",
    "orders:update",
    "orders:delete",
    "products:write",
    "products:delete",
    "categories:write",
    "customers:read",
    "customers:delete",
    "payments:read",
    "delivery:write",
    "team:manage",
    "audit:read",
  ],
  store_manager: [
    "admin:access",
    "orders:read",
    "orders:update",
    "products:write",
    "products:delete",
    "categories:write",
    "customers:read",
    "payments:read",
    "delivery:write",
  ],
  fulfillment_staff: [
    "admin:access",
    "orders:read",
    "orders:update",
    "delivery:write",
  ],
  support: ["admin:access", "orders:read", "customers:read"],
  customer: [],
};

/**
 * Normalizes role strings stored in D1 or display labels into canonical AppRole.
 */
export function normalizeRole(rawRole: string | null | undefined): AppRole {
  const cleaned = (rawRole || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (cleaned === "admin" || cleaned === "super_admin" || cleaned === "owner") {
    return "admin";
  }
  if (cleaned === "store_manager" || cleaned === "manager") {
    return "store_manager";
  }
  if (
    cleaned === "fulfillment_staff" ||
    cleaned === "fulfillment" ||
    cleaned === "dispatch"
  ) {
    return "fulfillment_staff";
  }
  if (cleaned === "support") {
    return "support";
  }
  return "customer";
}

export function isStaffRole(rawRole: string | null | undefined): boolean {
  return normalizeRole(rawRole) !== "customer";
}

export function hasPermission(
  rawRole: string | null | undefined,
  permission: Permission,
): boolean {
  const role = normalizeRole(rawRole);
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getPermissionsForRole(
  rawRole: string | null | undefined,
): readonly Permission[] {
  return ROLE_PERMISSIONS[normalizeRole(rawRole)];
}

export function getRoleLabel(rawRole: string | null | undefined): string {
  return ROLE_LABELS[normalizeRole(rawRole)];
}

/**
 * Maps an admin portal route path to the minimum permission required to view it.
 */
export function getRequiredPermissionForAdminPath(
  pathname: string,
): Permission | null {
  if (pathname === "/admin") return "admin:access";
  if (pathname.startsWith("/admin/orders")) return "orders:read";
  if (pathname.startsWith("/admin/products")) return "products:write";
  if (pathname.startsWith("/admin/customers")) return "customers:read";
  if (pathname.startsWith("/admin/delivery")) return "delivery:write";
  if (pathname.startsWith("/admin/audit")) return "audit:read";
  if (pathname.startsWith("/admin/settings")) return "admin:access";
  return "admin:access";
}
