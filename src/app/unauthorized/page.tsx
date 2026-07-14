import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BUSINESS_NAME, SYSTEM_NAME } from "@/lib/constants";
import { createClient } from "@/server/supabase/server";

export default async function UnauthorizedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{SYSTEM_NAME}</p>
          <CardTitle>Access denied</CardTitle>
          <CardDescription>
            Your account cannot access {BUSINESS_NAME} POS. It may be inactive, missing a role, or
            not provisioned for this system.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          {user ? (
            <form action={logoutAction}>
              <Button type="submit" variant="default">
                Sign out
              </Button>
            </form>
          ) : (
            <Button asChild>
              <Link href="/login">Back to sign in</Link>
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
