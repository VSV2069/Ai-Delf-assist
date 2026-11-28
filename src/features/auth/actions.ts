"use server";

import { redirect } from "next/navigation";

import { siteConfig } from "@/config/site";
import { DEFAULT_AFTER_SIGN_IN, safeNextPath } from "@/lib/auth/routes";
import { getSupabasePublicConfig, SUPABASE_NOT_CONFIGURED_MESSAGE } from "@/lib/env/public";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/server/auth/session";

import { authErrorMessage } from "./errors";
import {
  type AuthFormState,
  fieldErrorsOf,
  forgotPasswordSchema,
  formDataToObject,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schemas";

const ONBOARDING_PATH = "/onboarding";

function pick(values: Record<string, string>, keys: readonly string[]): Record<string, string> {
  return Object.fromEntries(keys.filter((key) => key in values).map((key) => [key, values[key]!]));
}

/** Absolute URL of the PKCE callback, built from the configured site URL (never the Host header). */
function authCallbackUrl(next: string): string {
  const url = new URL("/auth/callback", siteConfig.url);
  url.searchParams.set("next", safeNextPath(next));
  return url.toString();
}

function notConfigured(values?: Record<string, string>): AuthFormState {
  return { status: "error", message: SUPABASE_NOT_CONFIGURED_MESSAGE, values };
}

export async function signUpAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = formDataToObject(formData);
  const values = pick(raw, ["displayName", "email"]);
  const parsed = signUpSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  if (!getSupabasePublicConfig()) return notConfigured(values);

  const { displayName, email, password, timezone, plan } = parsed.data;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: authCallbackUrl(ONBOARDING_PATH),
      // Read by public.handle_new_user() to create the profile.
      data: { display_name: displayName, timezone, signup_plan: plan ?? "free" },
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return {
        status: "error",
        message: "An account with this email already exists. Sign in instead.",
        values,
      };
    }
    return { status: "error", message: authErrorMessage(error), values };
  }

  // Email confirmation disabled: the learner is signed in straight away.
  if (data.session) redirect(ONBOARDING_PATH);

  // With confirmation enabled Supabase answers the same way for new and
  // existing addresses, so this message never reveals whether one exists.
  return {
    status: "success",
    message: `We sent a confirmation link to ${email}. Open it on this device to activate your account.`,
  };
}

export async function signInAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = formDataToObject(formData);
  const values = pick(raw, ["email"]);
  const parsed = signInSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  if (!getSupabasePublicConfig()) return notConfigured(values);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { status: "error", message: authErrorMessage(error), values };
  }

  redirect(safeNextPath(parsed.data.next, DEFAULT_AFTER_SIGN_IN));
}

export async function signOutAction(): Promise<void> {
  if (getSupabasePublicConfig()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

export async function requestPasswordResetAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const raw = formDataToObject(formData);
  const values = pick(raw, ["email"]);
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values };
  }
  if (!getSupabasePublicConfig()) return notConfigured(values);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: authCallbackUrl("/reset-password"),
  });
  // Only rate limits are surfaced; other outcomes look identical so the form
  // never reveals whether an account exists.
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { status: "error", message: authErrorMessage(error), values };
  }

  return {
    status: "success",
    message: `If an account exists for ${parsed.data.email}, a reset link is on its way. Check your inbox.`,
  };
}

export async function updatePasswordAction(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };
  }
  if (!getSupabasePublicConfig()) return notConfigured();

  const user = await getSessionUser();
  if (!user) {
    return {
      status: "error",
      message: "Your reset link has expired. Request a new one to continue.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return { status: "error", message: authErrorMessage(error) };
  }

  redirect(DEFAULT_AFTER_SIGN_IN);
}
