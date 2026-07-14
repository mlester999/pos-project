import type { AppRole } from "@/lib/constants";

export type { AppRole };

export type SessionUser = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  isActive: boolean;
};

export type AuthFailureReason =
  | "unauthenticated"
  | "inactive"
  | "missing_role"
  | "unsupported_role"
  | "forbidden";
