import { publicEnvSchema } from "@/lib/env/schemas";

export type PublicEnv = {
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
  NEXT_PUBLIC_APP_URL: string;
};

/**
 * Validates public (browser-safe) environment variables.
 * Safe to call from client components — never includes server secrets.
 */
export function getPublicEnv(): PublicEnv {
  const candidate = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  };

  const parsed = publicEnvSchema.safeParse(candidate);

  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join("; ");
    throw new Error(`Invalid public environment configuration: ${message}`);
  }

  return parsed.data;
}

export function validatePublicEnv(input: Record<string, unknown>) {
  return publicEnvSchema.safeParse(input);
}
