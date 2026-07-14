import { type NextRequest, NextResponse } from "next/server";

import { updateSession } from "@/server/supabase/middleware";

/**
 * Session refresh only. Authorization is enforced in server layouts/actions.
 * Middleware alone is not treated as authorization.
 */
export async function middleware(request: NextRequest) {
  const response = await updateSession(request);

  // Prevent open redirects if future code uses returnUrl query params.
  const returnTo = request.nextUrl.searchParams.get("returnTo");
  if (returnTo && !returnTo.startsWith("/")) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("returnTo");
    return NextResponse.redirect(clean);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static assets and images.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
