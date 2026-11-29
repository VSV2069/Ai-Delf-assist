import "server-only";

import { trackWeaknesses, type MistakeRecord, type RuleWeakness } from "@/domain/weaknesses";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";

/** How far back the tracker looks. */
export const MISTAKE_HISTORY_DAYS = 90;

export interface PracticeLesson {
  id: string;
  title: string;
  level: string;
}

export interface MistakesData {
  weaknesses: RuleWeakness[];
  /** Catalogue grammar lessons by the rule key they teach. */
  lessons: Record<string, PracticeLesson>;
  totalMistakes: number;
}

/** The learner's validated mistakes, grouped by rule (RLS-scoped). */
export async function loadMistakes(user: SessionUser, now = Date.now()): Promise<MistakesData> {
  const supabase = await createSupabaseServerClient();
  const since = new Date(now - MISTAKE_HISTORY_DAYS * 86_400_000).toISOString();
  const [errors, lessons] = await Promise.all([
    supabase
      .from("grammar_errors")
      .select(
        "rule_key, category, original_text, corrected_text, explanation, severity, created_at, session_id",
      )
      .eq("user_id", user.id)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("learning_materials")
      .select("id, title, level, content")
      .eq("kind", "grammar_lesson")
      .eq("is_published", true),
  ]);
  if (errors.error) throw errors.error;
  if (lessons.error) throw lessons.error;

  const records: MistakeRecord[] = (errors.data ?? []).map((row) => ({
    ruleKey: row.rule_key,
    category: row.category,
    original: row.original_text,
    corrected: row.corrected_text,
    explanation: row.explanation,
    severity: row.severity,
    createdAt: row.created_at,
    sessionId: row.session_id,
  }));

  const byRule: Record<string, PracticeLesson> = {};
  for (const lesson of lessons.data ?? []) {
    const ruleKey = (lesson.content as { ruleKey?: unknown } | null)?.ruleKey;
    if (typeof ruleKey === "string" && !byRule[ruleKey]) {
      byRule[ruleKey] = { id: lesson.id, title: lesson.title, level: lesson.level };
    }
  }
  return {
    weaknesses: trackWeaknesses(records, now),
    lessons: byRule,
    totalMistakes: records.length,
  };
}
