import { BUSINESS_NAME, roleDisplayName, SYSTEM_NAME } from "@/lib/constants";
import type { SessionUser } from "@/types/auth";

import { LogoutButton } from "@/components/layout/logout-button";
import { Badge } from "@/components/ui/badge";

type AppShellProps = {
  user: SessionUser;
  businessName?: string;
  children: React.ReactNode;
};

export function AppShell({ user, businessName = BUSINESS_NAME, children }: AppShellProps) {
  const badgeVariant = user.role === "admin" ? "admin" : "cashier";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {SYSTEM_NAME}
            </p>
            <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">{businessName}</h1>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <div className="text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-900">{user.fullName}</span>
                <Badge variant={badgeVariant}>{roleDisplayName(user.role)}</Badge>
              </div>
              <p className="text-slate-500">{user.email}</p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
