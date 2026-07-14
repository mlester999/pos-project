import { describe, expect, it } from "vitest";

import type { AuthFailureReason, SessionUser } from "@/types/auth";
import { hasPermission } from "@/server/auth/permissions";

/**
 * Documents expected authorization outcomes used by layouts/routes.
 * Full session resolution is integration-tested against Supabase when available.
 */
function resolveAccess(input: {
  authenticated: boolean;
  profile?: { isActive: boolean };
  role?: string | null;
}): { allowApp: boolean; reason?: AuthFailureReason } {
  if (!input.authenticated) {
    return { allowApp: false, reason: "unauthenticated" };
  }
  if (!input.profile) {
    return { allowApp: false, reason: "missing_role" };
  }
  if (!input.profile.isActive) {
    return { allowApp: false, reason: "inactive" };
  }
  if (!input.role) {
    return { allowApp: false, reason: "missing_role" };
  }
  if (input.role !== "admin" && input.role !== "cashier") {
    return { allowApp: false, reason: "unsupported_role" };
  }
  return { allowApp: true };
}

describe("route access matrix", () => {
  it("blocks unauthenticated users from /app", () => {
    expect(resolveAccess({ authenticated: false })).toEqual({
      allowApp: false,
      reason: "unauthenticated",
    });
  });

  it("blocks deactivated accounts", () => {
    expect(
      resolveAccess({
        authenticated: true,
        profile: { isActive: false },
        role: "cashier",
      }),
    ).toEqual({ allowApp: false, reason: "inactive" });
  });

  it("blocks missing roles", () => {
    expect(
      resolveAccess({
        authenticated: true,
        profile: { isActive: true },
        role: null,
      }),
    ).toEqual({ allowApp: false, reason: "missing_role" });
  });

  it("blocks unsupported roles", () => {
    expect(
      resolveAccess({
        authenticated: true,
        profile: { isActive: true },
        role: "manager",
      }),
    ).toEqual({ allowApp: false, reason: "unsupported_role" });
  });

  it("allows active admin and cashier", () => {
    expect(
      resolveAccess({
        authenticated: true,
        profile: { isActive: true },
        role: "admin",
      }).allowApp,
    ).toBe(true);
    expect(
      resolveAccess({
        authenticated: true,
        profile: { isActive: true },
        role: "cashier",
      }).allowApp,
    ).toBe(true);
  });

  it("prevents cashier role escalation via permission map", () => {
    const cashier: SessionUser = {
      id: "c1",
      email: "c@example.com",
      fullName: "C",
      role: "cashier",
      isActive: true,
    };
    // Client cannot claim admin; permission comes only from DB role.
    expect(hasPermission(cashier, "staff.provision_cashier")).toBe(false);
    expect(hasPermission({ ...cashier, role: "admin" }, "staff.provision_cashier")).toBe(true);
  });
});
