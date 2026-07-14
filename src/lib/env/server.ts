import "server-only";

import { getPublicEnv } from "@/lib/env/public";
import { serverSecretsSchema } from "@/lib/env/schemas";

export type ServerEnv = ReturnType<typeof getPublicEnv> & {
  SUPABASE_SERVICE_ROLE_KEY: string;
  BOOTSTRAP_SECRET?: string;
  BOOTSTRAP_DISABLED?: boolean;
};

/**
 * Server-only environment (includes secrets). Never import from client components.
 */
export function getServerEnv(): ServerEnv {
  const publicEnv = getPublicEnv();

  const parsed = serverSecretsSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    BOOTSTRAP_SECRET: process.env.BOOTSTRAP_SECRET,
    BOOTSTRAP_DISABLED: process.env.BOOTSTRAP_DISABLED ?? "false",
  });

  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new Error(`Invalid server environment configuration: ${message}`);
  }

  return {
    ...publicEnv,
    ...parsed.data,
  };
}

export function validateServerSecrets(input: {
  SUPABASE_SERVICE_ROLE_KEY?: unknown;
  BOOTSTRAP_SECRET?: unknown;
  BOOTSTRAP_DISABLED?: unknown;
}) {
  return serverSecretsSchema.safeParse(input);
}
