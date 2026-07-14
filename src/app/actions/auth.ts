"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { loginSchema } from "@/lib/validators/auth";
import { createClient } from "@/server/supabase/server";

export type LoginActionState = {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
};

/**
 * Authenticate with Supabase email/password.
 * Does not expose whether an email exists; returns a generic error on failure.
 */
export async function loginAction(
  _prev: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const raw = {
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: LoginActionState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "email" || key === "password") {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    // Generic message — do not reveal account existence or lockout details.
    return { error: "Invalid email or password." };
  }

  // Post-login authorization is enforced by /app layout (active + role).
  revalidatePath("/", "layout");
  redirect("/app");
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
