import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { BUSINESS_NAME } from "@/lib/constants";
import { getSessionUser } from "@/server/auth/session";
import { createClient } from "@/server/supabase/server";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionUser();

  if (!session.ok) {
    if (session.reason === "unauthenticated") {
      redirect("/login");
    }
    redirect("/unauthorized");
  }

  let businessName = BUSINESS_NAME;
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("business_settings")
      .select("business_name")
      .limit(1)
      .maybeSingle();
    if (data?.business_name) {
      businessName = data.business_name;
    }
  } catch {
    // Fall back to constant if settings unavailable (e.g. migrations not applied yet).
  }

  return (
    <AppShell user={session.user} businessName={businessName}>
      {children}
    </AppShell>
  );
}
