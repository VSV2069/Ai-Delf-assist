"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import {
  DELETE_CONFIRMATION,
  displayNameSchema,
  preferencesSchema,
  toPreferencesRow,
} from "@/domain/preferences";
import { type ActionResult, failure } from "@/lib/actions/result";
import { getServerEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth/session";

export async function updatePreferencesAction(input: unknown): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Please check the highlighted settings.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Partial<Record<string, string[]>>,
    };
  }
  const user = await requireUser("/settings");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("user_preferences")
    .update(toPreferencesRow(parsed.data))
    .eq("user_id", user.id);
  if (error)
    return failure("We couldn’t save your settings. Please try again.", "preferences", error);
  refresh();
  return { ok: true };
}

export async function updateDisplayNameAction(input: unknown): Promise<ActionResult> {
  const parsed = displayNameSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your name." };
  }
  const user = await requireUser("/settings");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data })
    .eq("id", user.id);
  if (error) return failure("We couldn’t save your name. Please try again.", "display-name", error);
  refresh();
  return { ok: true };
}

export async function deleteLearningDataAction(
  confirmation: unknown,
): Promise<ActionResult<{ deletedSessions: number }>> {
  if (confirmation !== DELETE_CONFIRMATION) {
    return { ok: false, message: `Type ${DELETE_CONFIRMATION} to confirm.` };
  }
  await requireUser("/settings");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("delete_my_learning_data");
  if (error)
    return failure("We couldn’t delete your data. Please try again.", "delete-data", error);
  refresh();
  return { ok: true, data: { deletedSessions: data ?? 0 } };
}

/**
 * Permanently deletes the auth user; every row cascades from it. Uses the
 * secret-key client for the verified user's own id only.
 */
export async function deleteAccountAction(confirmation: unknown): Promise<ActionResult> {
  if (confirmation !== DELETE_CONFIRMATION) {
    return { ok: false, message: `Type ${DELETE_CONFIRMATION} to confirm.` };
  }
  const user = await requireUser("/settings");
  if (!getServerEnv().SUPABASE_SECRET_KEY) {
    return {
      ok: false,
      message:
        "Account deletion isn’t available on this deployment yet (SUPABASE_SECRET_KEY is not configured). You can delete your learning data above.",
    };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error)
    return failure("We couldn’t delete your account. Please try again.", "delete-account", error);

  // The session now belongs to a deleted user; clear the cookies.
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/?account=deleted");
}
