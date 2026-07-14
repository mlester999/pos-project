import type { AppRole } from "@/lib/constants";
import type { SessionUser } from "@/types/auth";

/**
 * Phase 1 permissions only. Later phases extend this map carefully.
 */
export type Permission =
  | "app.access"
  | "admin.landing"
  | "cashier.landing"
  | "staff.provision_cashier";

const ROLE_PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  admin: ["app.access", "admin.landing", "cashier.landing", "staff.provision_cashier"],
  cashier: ["app.access", "cashier.landing"],
};

export function permissionsForRole(role: AppRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(user: SessionUser, permission: Permission): boolean {
  if (!user.isActive) {
    return false;
  }
  return permissionsForRole(user.role).includes(permission);
}

export function assertPermission(
  user: SessionUser | null,
  permission: Permission,
): asserts user is SessionUser {
  if (!user || !user.isActive || !hasPermission(user, permission)) {
    throw new AuthorizationError("You do not have permission to perform this action.");
  }
}

export class AuthorizationError extends Error {
  readonly code = "FORBIDDEN" as const;

  constructor(message = "Forbidden") {
    super(message);
    this.name = "AuthorizationError";
  }
}
