import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import {
  ADMIN_PAGE_SIZE,
  adminOverviewSchema,
  adminUserDetailSchema,
  adminUserRowSchema,
  type AdminUserQuery,
} from "@/domain/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { requireUser, type SessionUser } from "./auth/session";

/** Fresh check (reads auth.users), so a revoked role stops working at once. */
export const getIsAdmin = cache(async (): Promise<boolean> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("is_admin");
  return !error && data === true;
});

/**
 * Verified admin or a 404 — the console's existence is not revealed to
 * anyone else. Every admin page, action and loader calls this.
 */
export async function requireAdmin(returnTo = "/admin"): Promise<SessionUser> {
  const user = await requireUser(returnTo);
  if (!(await getIsAdmin())) notFound();
  return user;
}

export async function getAdminOverview() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw new Error("Could not load the admin overview.", { cause: error });
  return adminOverviewSchema.parse(data);
}

export async function listAdminUsers(query: AdminUserQuery) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_users", {
    p_search: query.q || undefined,
    p_filter: query.filter,
    p_limit: ADMIN_PAGE_SIZE,
    p_offset: (query.page - 1) * ADMIN_PAGE_SIZE,
  });
  if (error) throw new Error("Could not load users.", { cause: error });
  const rows = (data ?? []).map((row) => adminUserRowSchema.parse(row));
  return { rows, total: rows[0]?.total_count ?? 0 };
}

/** Opening a record is logged in the audit trail by the database function. */
export async function getAdminUser(userId: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_get_user", { p_user_id: userId });
  if (error) {
    if (error.code === "P0002" || error.code === "22P02") return null;
    throw new Error("Could not load this user.", { cause: error });
  }
  return adminUserDetailSchema.parse(data);
}

export async function listAdminMaterials() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_materials");
  if (error) throw new Error("Could not load content.", { cause: error });
  return data ?? [];
}

export async function listAdminAudit(limit = 100) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("admin_list_audit", { p_limit: limit });
  if (error) throw new Error("Could not load the audit log.", { cause: error });
  return data ?? [];
}
