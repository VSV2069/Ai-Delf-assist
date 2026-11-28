import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath, SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSupabasePublicConfig } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * PKCE callback for email confirmation and password recovery links
 * (Supabase redirects here with `?code=`). Exchanges the code for a session
 * cookie and continues to a safe, same-origin `next` path.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  const fail = (reason: string) => {
    const url = new URL(SIGN_IN_PATH, origin);
    url.searchParams.set("error", reason);
    return NextResponse.redirect(url);
  };

  // Supabase forwards verification failures as ?error_code=…
  const providerError = searchParams.get("error_code");
  if (providerError) return fail(providerError.slice(0, 64));
  if (!code) return fail("link_invalid");
  if (!getSupabasePublicConfig()) return fail("not_configured");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return fail(error.code ?? "link_invalid");

  return NextResponse.redirect(new URL(next, origin));
}
