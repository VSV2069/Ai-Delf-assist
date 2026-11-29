import "server-only";

import { cefrRank, type CefrLevel } from "@/domain/cefr";
import { NEW_CARD, scheduleCard, type CardStatus, type SrsGrade } from "@/domain/srs";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";

export interface Flashcard {
  itemId: string;
  lemma: string;
  partOfSpeech: string;
  gender: string | null;
  level: CefrLevel | null;
  translationEn: string;
  exampleFr: string | null;
  exampleEn: string | null;
  status: CardStatus;
}

export interface VocabularyOverview {
  /** Cards due for review now. */
  due: number;
  /** Cards in review or mastered. */
  learned: number;
  /** Catalogue words at the learner's level not started yet. */
  newAvailable: number;
}

/** New words introduced per session, so reviews stay manageable. */
export const NEW_PER_SESSION = 8;

const ITEM_COLUMNS =
  "id, lemma, part_of_speech, gender, level, translation_en, example_fr, example_en";

type Supabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

async function progressRows(supabase: Supabase, user: SessionUser) {
  const { data, error } = await supabase
    .from("vocabulary_progress")
    .select("item_id, status, due_at")
    .eq("user_id", user.id)
    .limit(5000);
  if (error) throw error;
  return data ?? [];
}

/** Catalogue words at or below the learner's level (RLS: catalogue + own). */
async function catalogue(supabase: Supabase, level: CefrLevel) {
  const { data, error } = await supabase
    .from("vocabulary_items")
    .select(ITEM_COLUMNS)
    .is("created_by", null)
    .order("lemma", { ascending: true })
    .limit(2000);
  if (error) throw error;
  return (data ?? []).filter((item) => !item.level || cefrRank(item.level) <= cefrRank(level));
}

export async function vocabularyOverview(
  user: SessionUser,
  level: CefrLevel,
  now = Date.now(),
): Promise<VocabularyOverview> {
  const supabase = await createSupabaseServerClient();
  const [progress, items] = await Promise.all([
    progressRows(supabase, user),
    catalogue(supabase, level),
  ]);
  const started = new Set(progress.map((row) => row.item_id));
  return {
    due: progress.filter((row) => Date.parse(row.due_at) <= now).length,
    learned: progress.filter((row) => row.status === "review" || row.status === "mastered").length,
    newAvailable: items.filter((item) => item.level === level && !started.has(item.id)).length,
  };
}

/** Due cards first (oldest due first), then a few new words — level first, then easier ones. */
export async function reviewQueue(
  user: SessionUser,
  level: CefrLevel,
  now = Date.now(),
): Promise<Flashcard[]> {
  const supabase = await createSupabaseServerClient();
  const [progress, items] = await Promise.all([
    progressRows(supabase, user),
    catalogue(supabase, level),
  ]);
  const byId = new Map(items.map((item) => [item.id, item]));
  const toCard = (item: (typeof items)[number], status: CardStatus): Flashcard => ({
    itemId: item.id,
    lemma: item.lemma,
    partOfSpeech: item.part_of_speech,
    gender: item.gender,
    level: item.level,
    translationEn: item.translation_en,
    exampleFr: item.example_fr,
    exampleEn: item.example_en,
    status,
  });
  const due = progress
    .filter((row) => Date.parse(row.due_at) <= now && byId.has(row.item_id))
    .sort((a, b) => Date.parse(a.due_at) - Date.parse(b.due_at))
    .map((row) => toCard(byId.get(row.item_id)!, row.status));
  const started = new Set(progress.map((row) => row.item_id));
  const fresh = items
    .filter((item) => !started.has(item.id))
    .sort((a, b) => {
      const atLevel = (item: typeof a) => (item.level === level ? 0 : 1);
      return atLevel(a) - atLevel(b) || cefrRank(b.level ?? "A1") - cefrRank(a.level ?? "A1");
    })
    .slice(0, NEW_PER_SESSION)
    .map((item) => toCard(item, "new"));
  return [...due, ...fresh];
}

/** Records one review and schedules the card's next appearance. */
export async function reviewCard(
  user: SessionUser,
  itemId: string,
  grade: SrsGrade,
  now = Date.now(),
): Promise<{ dueAt: string; status: CardStatus }> {
  const supabase = await createSupabaseServerClient();
  const item = await supabase.from("vocabulary_items").select("id").eq("id", itemId).maybeSingle();
  if (item.error) throw item.error;
  if (!item.data) throw new ApiError("NOT_FOUND", "This word is not available.");

  const existing = await supabase
    .from("vocabulary_progress")
    .select("ease_factor, interval_days, repetitions, times_correct, times_incorrect")
    .eq("user_id", user.id)
    .eq("item_id", itemId)
    .maybeSingle();
  if (existing.error) throw existing.error;
  const current = existing.data
    ? {
        easeFactor: existing.data.ease_factor,
        intervalDays: existing.data.interval_days,
        repetitions: existing.data.repetitions,
      }
    : NEW_CARD;
  const next = scheduleCard(current, grade, now);
  const { error } = await supabase.from("vocabulary_progress").upsert(
    {
      user_id: user.id,
      item_id: itemId,
      status: next.status,
      ease_factor: next.easeFactor,
      interval_days: next.intervalDays,
      repetitions: next.repetitions,
      due_at: next.dueAt,
      last_reviewed_at: new Date(now).toISOString(),
      times_correct: (existing.data?.times_correct ?? 0) + (grade === "again" ? 0 : 1),
      times_incorrect: (existing.data?.times_incorrect ?? 0) + (grade === "again" ? 1 : 0),
    },
    { onConflict: "user_id,item_id" },
  );
  if (error) throw error;
  return { dueAt: next.dueAt, status: next.status };
}
