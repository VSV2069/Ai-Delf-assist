import { z } from "zod";

import { CEFR_LEVELS } from "./cefr";

/**
 * Admin console contracts: URL parameters and the JSON returned by the
 * admin_* database functions (validated at the boundary, since generated
 * types cannot express nullability of RETURNS TABLE columns).
 */

export const ADMIN_USER_FILTERS = [
  "all",
  "unconfirmed",
  "onboarded",
  "not_onboarded",
  "blocked",
  "admins",
] as const;
export type AdminUserFilter = (typeof ADMIN_USER_FILTERS)[number];

export const ADMIN_USER_FILTER_LABELS: Record<AdminUserFilter, string> = {
  all: "All users",
  unconfirmed: "Email not confirmed",
  onboarded: "Onboarded",
  not_onboarded: "Not onboarded",
  blocked: "Blocked",
  admins: "Admins",
};

export const ADMIN_PAGE_SIZE = 25;

export interface AdminUserQuery {
  q: string;
  filter: AdminUserFilter;
  page: number;
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Tolerant parsing of /admin/users search params (bad input → defaults). */
export function parseAdminUserQuery(
  params: Record<string, string | string[] | undefined>,
): AdminUserQuery {
  const q = (first(params.q) ?? "").trim().slice(0, 100);
  const rawFilter = first(params.filter);
  const filter = (ADMIN_USER_FILTERS as readonly string[]).includes(rawFilter ?? "")
    ? (rawFilter as AdminUserFilter)
    : "all";
  const pageNumber = Number.parseInt(first(params.page) ?? "1", 10);
  const page =
    Number.isFinite(pageNumber) && pageNumber >= 1 && pageNumber <= 10_000 ? pageNumber : 1;
  return { q, filter, page };
}

export function adminUsersHref(query: Partial<AdminUserQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.filter && query.filter !== "all") params.set("filter", query.filter);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  const search = params.toString();
  return search ? `/admin/users?${search}` : "/admin/users";
}

const count = z.coerce.number().int().nonnegative();

export const adminOverviewSchema = z.object({
  total_users: count,
  confirmed_users: count,
  onboarded_users: count,
  blocked_users: count,
  signups_today: count,
  signups_7d: count,
  signups_30d: count,
  active_learners_7d: count,
  sessions_7d: count,
  completed_sessions_total: count,
  exam_attempts_7d: count,
  daily_signups: z.array(z.object({ day: z.string(), count })).default([]),
});
export type AdminOverview = z.infer<typeof adminOverviewSchema>;

const nullableTimestamp = z.string().nullable();
const level = z.enum(CEFR_LEVELS).nullable();

export const adminUserRowSchema = z.object({
  id: z.uuid(),
  email: z.string().nullable(),
  display_name: z.string().nullable(),
  created_at: z.string(),
  last_sign_in_at: nullableTimestamp,
  email_confirmed_at: nullableTimestamp,
  banned_until: nullableTimestamp,
  is_admin: z.boolean(),
  current_level: level,
  target_level: level,
  onboarding_completed_at: nullableTimestamp,
  session_count: count,
  last_session_at: nullableTimestamp,
  total_count: count,
});
export type AdminUserRow = z.infer<typeof adminUserRowSchema>;

export const adminUserDetailSchema = z.object({
  account: z.object({
    id: z.uuid(),
    email: z.string().nullable(),
    created_at: z.string(),
    last_sign_in_at: nullableTimestamp,
    email_confirmed_at: nullableTimestamp,
    banned_until: nullableTimestamp,
    is_admin: z.boolean(),
    signup_plan: z.string().nullable(),
  }),
  profile: z
    .object({
      display_name: z.string().nullable(),
      current_level: level,
      target_level: level,
      timezone: z.string(),
      onboarding_completed_at: nullableTimestamp,
    })
    .nullable(),
  goal: z
    .object({
      objective: z.string(),
      intensity: z.string(),
      main_difficulty: z.string(),
      target_level: z.string(),
      target_exam_date: z.string().nullable(),
      weekly_minutes_goal: count,
    })
    .nullable(),
  privacy: z
    .object({
      store_transcripts: z.boolean(),
      camera_analysis_enabled: z.boolean(),
      data_retention_days: z.number().int().nullable(),
    })
    .nullable(),
  sessions: z.array(
    z.object({
      id: z.uuid(),
      kind: z.string(),
      mode: z.string(),
      level: z.string(),
      status: z.string(),
      created_at: z.string(),
      duration_seconds: z.number().int().nullable(),
      title: z.string().nullable(),
    }),
  ),
  session_totals: z.object({ total: count, completed: count, total_seconds: count }),
});
export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;

export function isBlocked(bannedUntil: string | null, now: Date = new Date()): boolean {
  return bannedUntil !== null && Date.parse(bannedUntil) > now.getTime();
}

/** GoTrue ban duration used for "block": effectively permanent (100 years). */
export const BLOCK_BAN_DURATION = "876000h";
