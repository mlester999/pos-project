import { describe, expect, it } from "vitest";

import { serverSecretsSchema } from "@/lib/env/schemas";

describe("server secret validation", () => {
  it("accepts service role key", () => {
    const result = serverSecretsSchema.safeParse({
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      BOOTSTRAP_DISABLED: "false",
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty service role key", () => {
    const result = serverSecretsSchema.safeParse({
      SUPABASE_SERVICE_ROLE_KEY: "",
    });
    expect(result.success).toBe(false);
  });

  it("requires bootstrap secret length when provided", () => {
    const result = serverSecretsSchema.safeParse({
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      BOOTSTRAP_SECRET: "short",
    });
    expect(result.success).toBe(false);
  });
});
