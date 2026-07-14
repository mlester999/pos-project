export const BUSINESS_NAME = "J & J LIM Business Center";
export const SYSTEM_NAME = "Basic Web-Based POS";
export const DEVELOPER_NAME = "AIvanza Solutions";

export const APP_ROLES = ["admin", "cashier"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export function isAppRole(value: unknown): value is AppRole {
  return typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);
}

export function roleDisplayName(role: AppRole): string {
  return role === "admin" ? "Administrator" : "Cashier";
}
