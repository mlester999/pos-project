import "server-only";

import {
  adminAlreadyExists as adminExistsCore,
  provisionStaffUser as provisionCore,
  type ProvisionResult,
} from "@/lib/provisioning/staff";
import type { AppRole } from "@/lib/constants";
import { createAdminClient } from "@/server/supabase/admin";

export type { ProvisionResult };

/**
 * App-server wrapper around provisioning (service role).
 * Prefer CLI scripts for Phase 1 bootstrap; this is available for future admin-only ops.
 */
export async function provisionStaffUser(params: {
  email: string;
  password: string;
  fullName: string;
  role: AppRole;
  auditAction: "auth.bootstrap" | "auth.provision_cashier";
  actorId?: string | null;
}): Promise<ProvisionResult> {
  const admin = createAdminClient();
  return provisionCore(admin, params);
}

export async function adminAlreadyExists(): Promise<boolean> {
  const admin = createAdminClient();
  return adminExistsCore(admin);
}
