import { describe, expect, it } from "vitest";

import { isAppRole, roleDisplayName } from "@/lib/constants";

describe("role guards", () => {
  it("accepts only admin and cashier", () => {
    expect(isAppRole("admin")).toBe(true);
    expect(isAppRole("cashier")).toBe(true);
    expect(isAppRole("superadmin")).toBe(false);
    expect(isAppRole("")).toBe(false);
    expect(isAppRole(null)).toBe(false);
    expect(isAppRole(undefined)).toBe(false);
  });

  it("maps display names", () => {
    expect(roleDisplayName("admin")).toBe("Administrator");
    expect(roleDisplayName("cashier")).toBe("Cashier");
  });
});
