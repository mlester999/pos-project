import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BUSINESS_NAME, DEVELOPER_NAME, SYSTEM_NAME } from "@/lib/constants";
import { getSessionUser } from "@/server/auth/session";

export default async function LoginPage() {
  const session = await getSessionUser();
  if (session.ok) {
    redirect("/app");
  }

  // Authenticated but not authorized (inactive / missing role) → unauthorized
  if (
    !session.ok &&
    (session.reason === "inactive" ||
      session.reason === "missing_role" ||
      session.reason === "unsupported_role")
  ) {
    redirect("/unauthorized");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-slate-200 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            {SYSTEM_NAME}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {BUSINESS_NAME}
          </h1>
          <p className="mt-1 text-sm text-slate-600">Staff sign-in</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign in</CardTitle>
            <CardDescription>
              Use your assigned Administrator or Cashier account. Public registration is not
              available.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-xs text-slate-500">
          Developed by {DEVELOPER_NAME}
        </p>
      </div>
    </div>
  );
}
