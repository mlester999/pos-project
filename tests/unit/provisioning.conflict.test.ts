import { describe, expect, it, vi } from "vitest";

import { adminAlreadyExists, provisionStaffUser } from "@/lib/provisioning/staff";

function createMockAdmin(options: {
  existingProfile?: { id: string; email: string } | null;
  existingRole?: { role: string } | null;
  adminCount?: number;
}) {
  const from = vi.fn((table: string) => {
    if (table === "profiles") {
      return {
        select: () => ({
          ilike: () => ({
            maybeSingle: async () => ({ data: options.existingProfile ?? null, error: null }),
          }),
        }),
        upsert: async () => ({ error: null }),
      };
    }
    if (table === "user_roles") {
      return {
        select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
          if (opts?.head) {
            return {
              eq: async () => ({ count: options.adminCount ?? 0, error: null }),
            };
          }
          return {
            eq: () => ({
              maybeSingle: async () => ({ data: options.existingRole ?? null, error: null }),
            }),
          };
        },
        insert: async () => ({ error: null }),
      };
    }
    if (table === "audit_logs") {
      return {
        insert: async () => ({ error: null }),
      };
    }
    return {};
  });

  return {
    from,
    auth: {
      admin: {
        createUser: async () => ({
          data: { user: { id: "new-user-id" } },
          error: null,
        }),
        listUsers: async () => ({ data: { users: [] }, error: null }),
      },
    },
  } as unknown as Parameters<typeof provisionStaffUser>[0];
}

describe("provisioning conflict protection", () => {
  it("refuses when profile already has a role", async () => {
    const admin = createMockAdmin({
      existingProfile: { id: "u1", email: "admin@example.com" },
      existingRole: { role: "admin" },
    });

    const result = await provisionStaffUser(admin, {
      email: "admin@example.com",
      password: "long-enough-password",
      fullName: "Admin",
      role: "admin",
      auditAction: "auth.bootstrap",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("ALREADY_PROVISIONED");
    }
  });

  it("detects existing admin for bootstrap guard", async () => {
    const admin = createMockAdmin({ adminCount: 1 });
    await expect(adminAlreadyExists(admin)).resolves.toBe(true);
  });

  it("allows bootstrap when no admin exists", async () => {
    const admin = createMockAdmin({ adminCount: 0 });
    await expect(adminAlreadyExists(admin)).resolves.toBe(false);
  });
});
