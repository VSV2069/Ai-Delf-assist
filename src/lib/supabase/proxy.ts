import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicConfig } from "@/lib/env/public";

import type { Database } from "./database.types";

export interface SessionUpdate {
  response: NextResponse;
  isAuthenticated: boolean;
  /** app_metadata.role claim — optimistic only; the DAL re-checks the database. */
  hasAdminClaim: boolean;
}

/**
 * Refreshes the Supabase session cookie for this request and reports whether
 * a valid session exists. Follows the @supabase/ssr contract: `setAll` writes
 * cookies to both the forwarded request and the response, plus the
 * no-cache headers the library supplies.
 */
export async function updateSession(request: NextRequest): Promise<SessionUpdate> {
  let response = NextResponse.next({ request });
  const config = getSupabasePublicConfig();
  if (!config) {
    return { response, isAuthenticated: false, hasAdminClaim: false };
  }

  const supabase = createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  try {
    // Do not run code between client creation and getClaims(): it refreshes
    // an expired session and verifies the JWT.
    const { data, error } = await supabase.auth.getClaims();
    const claims = error ? undefined : data?.claims;
    const appMetadata = claims?.app_metadata as { role?: unknown } | undefined;
    return {
      response,
      isAuthenticated: Boolean(claims?.sub),
      hasAdminClaim: appMetadata?.role === "admin",
    };
  } catch {
    // Auth service unreachable: treat as signed out for optimistic routing;
    // protected pages still verify through the DAL.
    return { response, isAuthenticated: false, hasAdminClaim: false };
  }
}
