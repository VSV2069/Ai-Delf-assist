"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { BLOCK_BAN_DURATION } from "@/domain/admin";
import { DELETE_CONFIRMATION } from "@/domain/preferences";
import { type ActionResult, failure } from "@/lib/actions/result";
import { getServerEnv } from "@/lib/env/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/server/admin";

const userIdSchema = z.uuid();

const SECRET_KEY_MISSING =
  "This action needs SUPABASE_SECRET_KEY on the server. Read-only admin views work without it.";

async function recordAction(
  action: "user_blocked" | "user_unblocked" | "user_deleted",
  targetUserId: string,
  details: Record<string, string> = {},
) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_record_action", {
    p_action: action,
    p_target_user_id: targetUserId,
    p_details: details,
  });
  if (error) console.error(`[admin] audit write failed (code=${error.code})`);
}

export async function setUserBlockedAction(
  userId: unknown,
  blocked: boolean,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = userIdSchema.safeParse(userId);
  if (!parsed.success) return { ok: false, message: "Unknown user." };
  if (parsed.data === admin.id) return { ok: false, message: "You can’t block your own account." };
  if (!getServerEnv().SUPABASE_SECRET_KEY) return { ok: false, message: SECRET_KEY_MISSING };

  const { error } = await createSupabaseAdminClient().auth.admin.updateUserById(parsed.data, {
    ban_duration: blocked ? BLOCK_BAN_DURATION : "none",
  });
  if (error)
    return failure("We couldn’t update this account. Please try again.", "admin-block", error);

  await recordAction(blocked ? "user_blocked" : "user_unblocked", parsed.data);
  refresh();
  return { ok: true };
}

export async function deleteUserAction(
  userId: unknown,
  confirmation: unknown,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = userIdSchema.safeParse(userId);
  if (!parsed.success) return { ok: false, message: "Unknown user." };
  if (confirmation !== DELETE_CONFIRMATION) {
    return { ok: false, message: `Type ${DELETE_CONFIRMATION} to confirm.` };
  }
  if (parsed.data === admin.id) {
    return { ok: false, message: "Delete your own account from Settings instead." };
  }
  if (!getServerEnv().SUPABASE_SECRET_KEY) return { ok: false, message: SECRET_KEY_MISSING };

  const { error } = await createSupabaseAdminClient().auth.admin.deleteUser(parsed.data);
  if (error)
    return failure("We couldn’t delete this account. Please try again.", "admin-delete", error);

  await recordAction("user_deleted", parsed.data);
  refresh();
  return { ok: true };
}

export async function setMaterialPublishedAction(
  materialId: unknown,
  published: boolean,
): Promise<ActionResult> {
  await requireAdmin("/admin/content");
  const parsed = z.uuid().safeParse(materialId);
  if (!parsed.success) return { ok: false, message: "Unknown material." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("admin_set_material_published", {
    p_material_id: parsed.data,
    p_published: published,
  });
  if (error)
    return failure("We couldn’t update this material. Please try again.", "admin-publish", error);
  refresh();
  return { ok: true };
}
