/**
 * Controlled first-Administrator bootstrap (CLI only).
 *
 * Usage:
 *   pnpm bootstrap:admin -- \
 *     --email admin@example.com \
 *     --password 'strong-password-here' \
 *     --full-name 'Store Admin' \
 *     --secret "$BOOTSTRAP_SECRET"
 *
 * Never exposes the service-role key. Not an HTTP endpoint.
 */

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "node:path";

config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

import { adminAlreadyExists, provisionStaffUser } from "../src/lib/provisioning/staff";
import { bootstrapAdminSchema } from "../src/lib/validators/auth";

function parseArgs(argv: string[]) {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a?.startsWith("--")) continue;
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith("--")) {
      out[key] = val;
      i++;
    } else {
      out[key] = "true";
    }
  }
  return out;
}

function createScriptAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL.");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function main() {
  if (process.env.BOOTSTRAP_DISABLED === "true") {
    console.error("Bootstrap is disabled (BOOTSTRAP_DISABLED=true).");
    process.exit(1);
  }

  const args = parseArgs(process.argv.slice(2));
  const parsed = bootstrapAdminSchema.safeParse({
    email: args.email,
    password: args.password,
    fullName: args["full-name"] ?? args.fullName,
    bootstrapSecret: args.secret ?? process.env.BOOTSTRAP_SECRET,
  });

  if (!parsed.success) {
    console.error("Invalid bootstrap input:");
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }

  const expected = process.env.BOOTSTRAP_SECRET;
  if (!expected || expected.length < 16) {
    console.error("BOOTSTRAP_SECRET env is missing or too short.");
    process.exit(1);
  }

  if (parsed.data.bootstrapSecret !== expected) {
    console.error("Bootstrap secret mismatch.");
    process.exit(1);
  }

  const admin = createScriptAdmin();

  if (await adminAlreadyExists(admin)) {
    console.error(
      "An Administrator already exists. Refusing duplicate bootstrap. Use a controlled recovery process if needed.",
    );
    process.exit(1);
  }

  const result = await provisionStaffUser(admin, {
    email: parsed.data.email,
    password: parsed.data.password,
    fullName: parsed.data.fullName,
    role: "admin",
    auditAction: "auth.bootstrap",
  });

  if (!result.ok) {
    console.error(`Bootstrap failed [${result.code}]: ${result.message}`);
    process.exit(1);
  }

  console.log("Administrator provisioned successfully.");
  console.log(`  userId: ${result.userId}`);
  console.log(`  email:  ${result.email}`);
  console.log(`  role:   ${result.role}`);
  console.log("Set BOOTSTRAP_DISABLED=true after setup when appropriate.");
}

main().catch((err: unknown) => {
  console.error("Bootstrap failed unexpectedly.");
  if (err instanceof Error) {
    console.error(err.message);
  }
  process.exit(1);
});
