import { describe, expect, it } from "vitest";

import {
  assertPermission,
  AuthorizationError,
  hasPermission,
  permissionsForRole,
} from "@/server/auth/permissions";
import type { SessionUser } from "@/types/auth";

const admin: SessionUser = {
  id: "a1",
  email: "admin@example.com",
  fullName: "Admin",
  role: "admin",
  isActive: true,
};

const cashier: SessionUser = {
  id: "c1",
  email: "cashier@example.com",
  fullName: "Cashier",
  role: "cashier",
  isActive: true,
};

const inactiveCashier: SessionUser = {
  ...cashier,
  isActive: false,
};

describe("permissions", () => {
  it("grants admin landing to administrator", () => {
    expect(hasPermission(admin, "admin.landing")).toBe(true);
    expect(hasPermission(admin, "staff.provision_cashier")).toBe(true);
  });

  it("denies admin landing to cashier", () => {
    expect(hasPermission(cashier, "admin.landing")).toBe(false);
    expect(hasPermission(cashier, "staff.provision_cashier")).toBe(false);
  });

  it("allows cashier landing for cashier", () => {
    expect(hasPermission(cashier, "cashier.landing")).toBe(true);
    expect(hasPermission(cashier, "app.access")).toBe(true);
  });

  it("denies all permissions when inactive", () => {
    expect(hasPermission(inactiveCashier, "app.access")).toBe(false);
    expect(hasPermission(inactiveCashier, "cashier.landing")).toBe(false);
  });

  it("assertPermission throws for cashier on admin operation", () => {
    expect(() => assertPermission(cashier, "staff.provision_cashier")).toThrow(AuthorizationError);
  });

  it("assertPermission throws for null user", () => {
    expect(() => assertPermission(null, "app.access")).toThrow(AuthorizationError);
  });

  it("lists expected role permissions", () => {
    expect(permissionsForRole("admin")).toContain("staff.provision_cashier");
    expect(permissionsForRole("cashier")).not.toContain("staff.provision_cashier");
  });
});
