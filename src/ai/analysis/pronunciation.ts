import { z } from "zod";

import type { CefrLevel } from "@/domain/cefr";
import type { SupportLanguage } from "@/domain/learning";

import { clip, isLearnerQuote, learnerTexts, type QuotableTurn } from "../evaluation/quotes";

/**
 * Pronunciation impressions (pure). The realtime model hears the learner's
 * audio, so — on request, during a lesson — it is asked out of band (text
 * only, nothing added to the conversation) for up to three observations on
 * words the learner actually said. This is the teacher's impression from
 * listening, not a measured score: no numbers, nothing stored, never in exams.
 */
export const PRONUNCIATION_VERSION = "pron-2026.11.1";
/** `metadata.purpose` of the out-of-band request; identifies its events. */
export const PRONUNCIATION_PURPOSE = "pronunciation_review";
export const MAX_OBSERVATIONS = 3;
/** Fewer learner turns than this give the model too little to listen to. */
export const MIN_TURNS_FOR_PRONUNCIATION = 2;

export const PRONUNCIATION_FOCUS = [
  "nasal_vowels",
  "u_ou",
  "r",
  "e_sounds",
  "liaison",
  "silent_letters",
  "rhythm_intonation",
  "other",
] as const;
export type PronunciationFocus = (typeof PRONUNCIATION_FOCUS)[number];

export const PRONUNCIATION_FOCUS_LABELS: Record<PronunciationFocus, string> = {
  nasal_vowels: "Nasal vowels (an, on, in)",
  u_ou: "u / ou",
  r: "The French r",
  e_sounds: "é, è and e",
  liaison: "Liaison",
  silent_letters: "Silent letters",
  rhythm_intonation: "Rhythm and intonation",
  other: "Other",
};

export function pronunciationInstructions(
  level: CefrLevel,
  supportLanguage: SupportLanguage,
): string {
  const language = supportLanguage === "fr" ? "simple French" : "simple English";
  return [
    `Listen again to the learner's spoken French in this conversation (a ${level} learner). Do not speak.`,
    "Reply with JSON only, no other text, in this shape:",
    `{"observations":[{"word":"…","focus":"…","tip":"…"}],"overall":"…"}`,
    `- observations: at most ${MAX_OBSERVATIONS}, only about words you clearly heard the learner say; "word" is that word or a short phrase, written as the learner said it.`,
    `- focus: one of ${PRONUNCIATION_FOCUS.join(", ")}.`,
    `- tip: one short, practical sentence in ${language} (how to place the mouth, a similar word to compare).`,
    `- overall: one encouraging sentence in ${language} about intelligibility.`,
    "- No scores, no grades, no comments on accent origin. If you cannot judge, return an empty observations list.",
  ].join("\n");
}

const observationSchema = z.object({
  word: z.string(),
  focus: z.string(),
  tip: z.string(),
});
const modelSchema = z.object({
  observations: z.array(observationSchema),
  overall: z.string().optional(),
});

export interface PronunciationObservation {
  word: string;
  focus: PronunciationFocus;
  tip: string;
}

export interface PronunciationImpression {
  observations: PronunciationObservation[];
  overall: string | null;
}

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * Parses and validates the model's reply: only observations about words the
 * learner actually said (in the transcript) are kept. Returns null when the
 * reply isn't usable.
 */
export function validatePronunciation(
  text: string,
  turns: readonly QuotableTurn[],
): PronunciationImpression | null {
  const parsed = modelSchema.safeParse(extractJson(text));
  if (!parsed.success) return null;
  const texts = learnerTexts(turns);
  const seen = new Set<string>();
  const observations: PronunciationObservation[] = [];
  for (const item of parsed.data.observations) {
    const word = clip(item.word, 60);
    const tip = clip(item.tip, 240);
    if (!word || !tip || !isLearnerQuote(word, texts)) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const focus = (PRONUNCIATION_FOCUS as readonly string[]).includes(item.focus)
      ? (item.focus as PronunciationFocus)
      : "other";
    observations.push({ word, focus, tip });
    if (observations.length === MAX_OBSERVATIONS) break;
  }
  const overall = parsed.data.overall ? clip(parsed.data.overall, 240) : "";
  return { observations, overall: overall || null };
}
