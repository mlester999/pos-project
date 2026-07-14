import { describe, expect, it } from "vitest";

import { bootstrapAdminSchema, loginSchema, provisionCashierSchema } from "@/lib/validators/auth";

describe("loginSchema", () => {
  it("accepts valid credentials shape", () => {
    const result = loginSchema.safeParse({
      email: "admin@example.com",
      password: "password12",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "password12",
    });
    expect(result.success).toBe(false);
  });

  it("rejects short password", () => {
    const result = loginSchema.safeParse({
      email: "admin@example.com",
      password: "short",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty fields", () => {
    const result = loginSchema.safeParse({ email: "", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("bootstrapAdminSchema", () => {
  it("accepts strong bootstrap payload", () => {
    const result = bootstrapAdminSchema.safeParse({
      email: "admin@example.com",
      password: "long-enough-password",
      fullName: "Store Admin",
      bootstrapSecret: "sixteen-chars-ok!",
    });
    expect(result.success).toBe(true);
  });

  it("rejects short bootstrap secret", () => {
    const result = bootstrapAdminSchema.safeParse({
      email: "admin@example.com",
      password: "long-enough-password",
      fullName: "Store Admin",
      bootstrapSecret: "short",
    });
    expect(result.success).toBe(false);
  });
});

describe("provisionCashierSchema", () => {
  it("requires full name", () => {
    const result = provisionCashierSchema.safeParse({
      email: "cashier@example.com",
      password: "long-enough-password",
      fullName: "",
      bootstrapSecret: "sixteen-chars-ok!",
    });
    expect(result.success).toBe(false);
  });
});
