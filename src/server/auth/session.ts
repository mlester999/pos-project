import "server-only";

import { isAppRole } from "@/lib/constants";
import { createClient } from "@/server/supabase/server";
import type { AuthFailureReason, SessionUser } from "@/types/auth";

export type SessionResult =
  | { ok: true; user: SessionUser }
  | { ok: false; reason: AuthFailureReason };

/**
 * Resolve the authenticated application user from protected DB records.
 * Never trusts client-supplied roles.
 */
export async function getSessionUser(): Promise<SessionResult> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, reason: "unauthenticated" };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, full_name, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      return { ok: false, reason: "missing_role" };
    }

    if (!profile.is_active) {
      return { ok: false, reason: "inactive" };
    }

    const { data: roleRow, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (roleError || !roleRow?.role) {
      return { ok: false, reason: "missing_role" };
    }

    if (!isAppRole(roleRow.role)) {
      return { ok: false, reason: "unsupported_role" };
    }

    return {
      ok: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: roleRow.role,
        isActive: profile.is_active,
      },
    };
  } catch {
    // Fail closed: treat configuration/network failures as unauthenticated.
    return { ok: false, reason: "unauthenticated" };
  }
}

export async function requireSessionUser(): Promise<SessionUser> {
  const result = await getSessionUser();
  if (!result.ok) {
    throw new SessionError(result.reason);
  }
  return result.user;
}

export class SessionError extends Error {
  readonly reason: AuthFailureReason;

  constructor(reason: AuthFailureReason) {
    super(reason);
    this.name = "SessionError";
    this.reason = reason;
  }
}
