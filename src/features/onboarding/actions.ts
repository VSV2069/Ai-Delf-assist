"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { learningProfileSchema, toOnboardingRpcArgs } from "@/domain/onboarding";
import { type ActionResult, failure } from "@/lib/actions/result";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth/session";

/**
 * Saves the learning profile atomically through complete_onboarding().
 * `mode` only decides where the learner goes next.
 */
export async function saveLearningProfileAction(
  input: unknown,
  mode: "onboarding" | "settings",
): Promise<ActionResult> {
  const parsed = learningProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check the highlighted answers.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Partial<Record<string, string[]>>,
    };
  }

  await requireUser(mode === "onboarding" ? "/onboarding" : "/settings");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("complete_onboarding", toOnboardingRpcArgs(parsed.data));
  if (error) {
    return failure(
      "We couldn’t save your learning profile. Please try again.",
      "save-profile",
      error,
    );
  }

  if (mode === "onboarding") redirect("/dashboard");
  refresh();
  return { ok: true };
}
