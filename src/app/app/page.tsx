import { Shield, Store } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { roleDisplayName } from "@/lib/constants";
import { hasPermission } from "@/server/auth/permissions";
import { getSessionUser } from "@/server/auth/session";

export default async function AppHomePage() {
  const session = await getSessionUser();
  if (!session.ok) {
    // Layout already redirects; defensive.
    return null;
  }

  const { user } = session;
  const isAdmin = hasPermission(user, "admin.landing");
  const isCashier = hasPermission(user, "cashier.landing");

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h2>
        <p className="mt-1 text-slate-600">
          Signed in as {user.fullName} ({roleDisplayName(user.role)})
        </p>
      </div>

      {isAdmin ? (
        <Card className="border-indigo-100 bg-indigo-50/40">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-indigo-700" aria-hidden />
              <CardTitle className="text-indigo-950">Administrator access</CardTitle>
            </div>
            <CardDescription className="text-indigo-900/70">
              You are signed in with Administrator privileges. Product management, checkout, sales,
              and reporting will be enabled in later phases.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-indigo-950/80">
            <p>
              This area confirms that your account, role, and session are active. No operational
              modules are available yet.
            </p>
          </CardContent>
        </Card>
      ) : null}

      {isCashier && !isAdmin ? (
        <Card className="border-emerald-100 bg-emerald-50/40">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Store className="h-5 w-5 text-emerald-700" aria-hidden />
              <CardTitle className="text-emerald-950">Cashier access</CardTitle>
            </div>
            <CardDescription className="text-emerald-900/70">
              You are signed in with Cashier privileges. Point-of-sale checkout will be enabled in a
              later phase.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-emerald-950/80">
            <p>
              This area confirms that your account, role, and session are active. No operational
              modules are available yet.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
