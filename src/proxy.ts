import { NextResponse, type NextRequest } from "next/server";

import { isAdminPath, resolveAuthRedirect } from "@/lib/auth/routes";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Runs before every matched request:
 * 1. refreshes the Supabase session cookie;
 * 2. performs *optimistic* redirects (signed-out → sign-in, signed-in →
 *    away from guest-only pages). Pages still verify the user via the DAL.
 */
export async function proxy(request: NextRequest) {
  const { response, isAuthenticated, hasAdminClaim } = await updateSession(request);

  // The admin console answers 404 to everyone without the admin claim (signed
  // out included), so its existence is not revealed. requireAdmin() re-checks
  // the database on every request.
  if (isAdminPath(request.nextUrl.pathname) && !hasAdminClaim) {
    return NextResponse.rewrite(new URL("/__not-found", request.url), { status: 404 });
  }

  const target = resolveAuthRedirect(
    request.nextUrl.pathname,
    request.nextUrl.search,
    isAuthenticated,
  );

  if (!target) {
    return response;
  }

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep any refreshed session cookies and their no-cache headers.
  for (const cookie of response.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  const cacheControl = response.headers.get("cache-control");
  if (cacheControl) redirect.headers.set("cache-control", cacheControl);
  return redirect;
}

export const config = {
  matcher: [
    // Everything except Next internals and static files.
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)",
  ],
};
