import type { SupabaseClient } from "@supabase/supabase-js";

import type { AppRole } from "@/lib/constants";

export type ProvisionResult =
  | { ok: true; userId: string; email: string; role: AppRole }
  | { ok: false; code: string; message: string };

type ProvisionParams = {
  email: string;
  password: string;
  fullName: string;
  role: AppRole;
  auditAction: "auth.bootstrap" | "auth.provision_cashier";
  actorId?: string | null;
};

/**
 * Create or safely link Auth user + profile + single role.
 * Caller must supply a service-role Supabase client (server/script only).
 */
export async function provisionStaffUser(
  admin: SupabaseClient,
  params: ProvisionParams,
): Promise<ProvisionResult> {
  const email = params.email.trim().toLowerCase();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, email")
    .ilike("email", email)
    .maybeSingle();

  if (existingProfile) {
    const { data: existingRole } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", existingProfile.id)
      .maybeSingle();

    if (existingRole) {
      return {
        ok: false,
        code: "ALREADY_PROVISIONED",
        message: `A staff profile for this email already exists with role "${existingRole.role}".`,
      };
    }

    const { error: roleError } = await admin.from("user_roles").insert({
      user_id: existingProfile.id,
      role: params.role,
    });
    if (roleError) {
      return {
        ok: false,
        code: "ROLE_LINK_FAILED",
        message: "Failed to link role to existing profile.",
      };
    }

    await writeAudit(admin, params, existingProfile.id);
    return { ok: true, userId: existingProfile.id, email, role: params.role };
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: params.password,
    email_confirm: true,
    user_metadata: { full_name: params.fullName },
  });

  if (createError || !created.user) {
    const listed = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
    const found = listed.data?.users?.find((u) => u.email?.toLowerCase() === email);

    if (!found) {
      return {
        ok: false,
        code: "AUTH_CREATE_FAILED",
        message: "Unable to create authentication user.",
      };
    }

    return linkProfileAndRole(admin, found.id, email, params);
  }

  return linkProfileAndRole(admin, created.user.id, email, params);
}

async function linkProfileAndRole(
  admin: SupabaseClient,
  userId: string,
  email: string,
  params: ProvisionParams,
): Promise<ProvisionResult> {
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: userId,
      email,
      full_name: params.fullName,
      is_active: true,
    },
    { onConflict: "id" },
  );

  if (profileError) {
    return { ok: false, code: "PROFILE_FAILED", message: "Failed to create profile." };
  }

  const { data: existingRole } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (existingRole) {
    if (existingRole.role !== params.role) {
      return {
        ok: false,
        code: "ROLE_CONFLICT",
        message: `User already has role "${existingRole.role}".`,
      };
    }
    await writeAudit(admin, params, userId);
    return { ok: true, userId, email, role: params.role };
  }

  const { error: roleError } = await admin.from("user_roles").insert({
    user_id: userId,
    role: params.role,
  });

  if (roleError) {
    return { ok: false, code: "ROLE_FAILED", message: "Failed to assign role." };
  }

  await writeAudit(admin, params, userId);
  return { ok: true, userId, email, role: params.role };
}

async function writeAudit(admin: SupabaseClient, params: ProvisionParams, userId: string) {
  await admin.from("audit_logs").insert({
    actor_id: params.actorId ?? null,
    action: params.auditAction,
    entity_type: "profile",
    entity_id: userId,
    summary: `${params.auditAction} for ${params.role}`,
    metadata: { role: params.role, email: params.email.trim().toLowerCase() },
  });
}

export async function adminAlreadyExists(admin: SupabaseClient): Promise<boolean> {
  const { count, error } = await admin
    .from("user_roles")
    .select("*", { count: "exact", head: true })
    .eq("role", "admin");

  if (error) {
    throw new Error("Unable to check existing administrators.");
  }
  return (count ?? 0) > 0;
}
