import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { safeNextPath, SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSupabasePublicConfig } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const confirmSchema = z.object({
  token_hash: z.string().min(1).max(512),
  type: z.enum(["signup", "invite", "magiclink", "recovery", "email_change", "email"]),
});

/**
 * Token-hash confirmation (recommended email templates for SSR, see README):
 * works even when the link is opened on another device, unlike PKCE.
 * `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const parsed = confirmSchema.safeParse({
    token_hash: searchParams.get("token_hash"),
    type: searchParams.get("type"),
  });
  const defaultNext =
    parsed.success && parsed.data.type === "recovery" ? "/reset-password" : "/onboarding";
  const next = safeNextPath(searchParams.get("next"), defaultNext);

  const fail = (reason: string) => {
    const url = new URL(SIGN_IN_PATH, origin);
    url.searchParams.set("error", reason);
    return NextResponse.redirect(url);
  };

  if (!parsed.success) return fail("link_invalid");
  if (!getSupabasePublicConfig()) return fail("not_configured");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: parsed.data.token_hash,
    type: parsed.data.type as EmailOtpType,
  });
  if (error) return fail(error.code ?? "link_invalid");

  return NextResponse.redirect(new URL(next, origin));
}
