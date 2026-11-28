import "server-only";

import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { SIGN_IN_PATH, safeNextPath } from "@/lib/auth/routes";
import { getSupabasePublicConfig } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string | null;
}

/**
 * Data Access Layer entry point: the verified learner for this request, or
 * null. Uses getClaims(), which validates the JWT, rather than trusting the
 * cookie. Memoised per request with React `cache`.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Token validation depends on the current time, so this is request-time
  // work: exclude it from prerendering and runtime prefetches.
  await connection();
  if (!getSupabasePublicConfig()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null };
});

/** Verified learner or a redirect to sign-in (with a safe return path). */
export async function requireUser(returnTo?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    const next = returnTo ? `?next=${encodeURIComponent(safeNextPath(returnTo))}` : "";
    redirect(`${SIGN_IN_PATH}${next}`);
  }
  return user;
}
