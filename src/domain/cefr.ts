/**
 * CEFR levels (Common European Framework of Reference for Languages).
 * Single source of truth for level identifiers across UI, database and AI.
 * The database enum `cefr_level` must stay in sync with `CEFR_LEVELS`.
 */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type CefrLevel = (typeof CEFR_LEVELS)[number];

export interface CefrLevelInfo {
  level: CefrLevel;
  /** Official CEFR band label. */
  band: "Basic user" | "Independent user" | "Proficient user";
  name: string;
  /** Short learner-facing description, in English (UI language). */
  description: string;
  /** Diploma associated with the level. */
  diploma: `DELF ${"A1" | "A2" | "B1" | "B2"}` | `DALF ${"C1" | "C2"}`;
  /** First-person "can do" statements to help learners self-assess. */
  canDo: readonly [string, string];
}

export const CEFR_LEVEL_INFO: Record<CefrLevel, CefrLevelInfo> = {
  A1: {
    level: "A1",
    band: "Basic user",
    name: "Breakthrough",
    description: "Introduce yourself and handle simple everyday exchanges.",
    diploma: "DELF A1",
    canDo: [
      "I can introduce myself and answer simple questions about where I live.",
      "I can order in a café if the other person speaks slowly.",
    ],
  },
  A2: {
    level: "A2",
    band: "Basic user",
    name: "Waystage",
    description: "Talk about routines, family and familiar topics in short sentences.",
    diploma: "DELF A2",
    canDo: [
      "I can describe my daily routine and what I did last weekend.",
      "I can handle short everyday exchanges in shops and at the station.",
    ],
  },
  B1: {
    level: "B1",
    band: "Independent user",
    name: "Threshold",
    description: "Tell stories, explain plans and give simple reasons for an opinion.",
    diploma: "DELF B1",
    canDo: [
      "I can tell a story and explain my plans with simple reasons.",
      "I can follow most everyday conversations on familiar topics.",
    ],
  },
  B2: {
    level: "B2",
    band: "Independent user",
    name: "Vantage",
    description: "Argue a point of view clearly and discuss abstract topics fluently.",
    diploma: "DELF B2",
    canDo: [
      "I can argue a point of view and discuss its pros and cons.",
      "I can talk with native speakers without much strain on either side.",
    ],
  },
  C1: {
    level: "C1",
    band: "Proficient user",
    name: "Effective operational proficiency",
    description: "Express complex ideas spontaneously with precise, well-structured language.",
    diploma: "DALF C1",
    canDo: [
      "I can express complex ideas fluently without searching for words.",
      "I can adapt my language for social, academic and professional situations.",
    ],
  },
  C2: {
    level: "C2",
    band: "Proficient user",
    name: "Mastery",
    description: "Use French with nuance and ease in any academic or professional context.",
    diploma: "DALF C2",
    canDo: [
      "I can express fine shades of meaning precisely, even on complex subjects.",
      "I can understand virtually everything I hear, at natural speed.",
    ],
  },
};

export function isCefrLevel(value: unknown): value is CefrLevel {
  return typeof value === "string" && (CEFR_LEVELS as readonly string[]).includes(value);
}

/** Zero-based rank, useful for comparisons (A1 = 0 … C2 = 5). */
export function cefrRank(level: CefrLevel): number {
  return CEFR_LEVELS.indexOf(level);
}

export function compareCefr(a: CefrLevel, b: CefrLevel): number {
  return cefrRank(a) - cefrRank(b);
}

/** Levels strictly above `level`, used to offer sensible target levels. */
export function levelsAbove(level: CefrLevel): CefrLevel[] {
  return CEFR_LEVELS.filter((candidate) => cefrRank(candidate) > cefrRank(level));
}
