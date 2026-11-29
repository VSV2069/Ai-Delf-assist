import "server-only";

import {
  FEEDBACK_DIMENSIONS,
  reportMetricsSchema,
  type Band,
  type FeedbackDimension,
} from "@/ai/evaluation/learning-feedback";
import type { CefrLevel } from "@/domain/cefr";
import type { MainDifficulty } from "@/domain/learning";
import {
  aggregateWeaknesses,
  recommendNext,
  type CatalogueItem,
  type Recommendation,
  type Weakness,
} from "@/domain/recommendations";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

type Stats = Database["public"]["Functions"]["get_dashboard_stats"]["Returns"][number];

export interface RecentSession {
  id: string;
  kind: Database["public"]["Enums"]["session_kind"];
  mode: Database["public"]["Enums"]["teacher_mode"];
  level: CefrLevel;
  status: Database["public"]["Enums"]["session_status"];
  title: string;
  startedAt: string;
  durationSeconds: number | null;
}

export interface DashboardData {
  stats: Stats;
  recentSessions: RecentSession[];
  weaknesses: Weakness[];
  recommendation: Recommendation | null;
  /** Skill bands from the latest validated lesson report, if any. */
  latestSkills: { sessionId: string; date: string; bands: Record<FeedbackDimension, Band> } | null;
}

const EMPTY_STATS: Stats = {
  current_streak_days: 0,
  completed_sessions: 0,
  completed_lessons: 0,
  completed_exams: 0,
  total_session_seconds: 0,
  total_speaking_seconds: 0,
  last_session_at: "",
  week_session_seconds: 0,
};

const KIND_TITLES: Record<RecentSession["kind"], string> = {
  lesson: "Lesson",
  practice: "Speaking practice",
  exam: "Exam simulation",
  placement: "Placement conversation",
};

function ruleKeysOf(content: unknown): string[] {
  if (!content || typeof content !== "object") return [];
  const record = content as { ruleKey?: unknown; grammarFocus?: unknown };
  if (typeof record.ruleKey === "string") return [record.ruleKey];
  if (Array.isArray(record.grammarFocus)) {
    return record.grammarFocus.filter((key): key is string => typeof key === "string");
  }
  return [];
}

/** Everything the dashboard shows, read under the learner's RLS. */
export async function getDashboardData(
  user: SessionUser,
  learner: { level: CefrLevel; mainDifficulty: MainDifficulty | null },
): Promise<DashboardData> {
  const supabase = await createSupabaseServerClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [
    statsResult,
    sessionsResult,
    completedResult,
    errorsResult,
    catalogueResult,
    reportResult,
  ] = await Promise.all([
    supabase.rpc("get_dashboard_stats"),
    supabase
      .from("learning_sessions")
      .select(
        "id, kind, mode, level, status, topic, started_at, created_at, duration_seconds, learning_materials(title)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("learning_sessions")
      .select("material_id")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .not("material_id", "is", null),
    supabase
      .from("grammar_errors")
      .select("rule_key")
      .eq("user_id", user.id)
      .gte("created_at", since)
      .limit(500),
    supabase
      .from("learning_materials")
      .select("id, slug, kind, level, title, summary, estimated_minutes, content")
      .in("kind", ["speaking_topic", "grammar_lesson"])
      .eq("is_published", true),
    supabase
      .from("session_reports")
      .select("session_id, metrics, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const firstError =
    statsResult.error ??
    sessionsResult.error ??
    completedResult.error ??
    errorsResult.error ??
    catalogueResult.error ??
    reportResult.error;
  if (firstError) throw new Error("Could not load your dashboard.", { cause: firstError });

  const recentSessions: RecentSession[] = (sessionsResult.data ?? []).map((session) => ({
    id: session.id,
    kind: session.kind,
    mode: session.mode,
    level: session.level,
    status: session.status,
    title: session.learning_materials?.title ?? session.topic ?? KIND_TITLES[session.kind],
    startedAt: session.started_at ?? session.created_at,
    durationSeconds: session.duration_seconds,
  }));

  const weaknesses = aggregateWeaknesses((errorsResult.data ?? []).map((row) => row.rule_key));

  const catalogue: CatalogueItem[] = (catalogueResult.data ?? []).map((material) => ({
    id: material.id,
    slug: material.slug,
    kind: material.kind as CatalogueItem["kind"],
    level: material.level,
    title: material.title,
    summary: material.summary,
    estimatedMinutes: material.estimated_minutes,
    ruleKeys: ruleKeysOf(material.content),
  }));

  const recommendation = recommendNext({
    level: learner.level,
    mainDifficulty: learner.mainDifficulty,
    weaknesses,
    completedMaterialIds: new Set(
      (completedResult.data ?? [])
        .map((row) => row.material_id)
        .filter((id): id is string => id !== null),
    ),
    catalogue,
  });

  const metrics = reportResult.data
    ? reportMetricsSchema.safeParse(reportResult.data.metrics)
    : null;
  const latestSkills =
    reportResult.data && metrics?.success
      ? {
          sessionId: reportResult.data.session_id,
          date: reportResult.data.created_at,
          bands: Object.fromEntries(
            FEEDBACK_DIMENSIONS.map((key) => [
              key,
              metrics.data.dimensions[key]?.band ?? "insufficient_evidence",
            ]),
          ) as Record<FeedbackDimension, Band>,
        }
      : null;

  return {
    stats: statsResult.data?.[0] ?? EMPTY_STATS,
    recentSessions,
    weaknesses,
    recommendation,
    latestSkills,
  };
}
