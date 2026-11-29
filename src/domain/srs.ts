/**
 * Spaced repetition (pure), SM-2 style. A card answered "again" comes back in
 * ten minutes; otherwise its interval grows with the ease factor, which moves
 * with how hard the card felt. Dates are computed from `now` (ms).
 */
export const SRS_GRADES = ["again", "hard", "good", "easy"] as const;
export type SrsGrade = (typeof SRS_GRADES)[number];

export type CardStatus = "new" | "learning" | "review" | "mastered";

export interface CardState {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
}

export interface ScheduledCard extends CardState {
  status: CardStatus;
  dueAt: string;
}

export const NEW_CARD: CardState = { easeFactor: 2.5, intervalDays: 0, repetitions: 0 };

const DAY = 86_400_000;
const RELEARN_MS = 10 * 60_000;
const MIN_EASE = 1.3;
/** Interval after which a card counts as mastered. */
export const MASTERED_DAYS = 21;

const QUALITY: Record<SrsGrade, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export function scheduleCard(card: CardState, grade: SrsGrade, now: number): ScheduledCard {
  const quality = QUALITY[grade];
  const easeFactor = Math.max(
    MIN_EASE,
    Math.round((card.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))) * 100) /
      100,
  );
  if (grade === "again") {
    return {
      easeFactor,
      intervalDays: 0,
      repetitions: 0,
      status: "learning",
      dueAt: new Date(now + RELEARN_MS).toISOString(),
    };
  }
  const repetitions = card.repetitions + 1;
  let intervalDays =
    repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(card.intervalDays * easeFactor);
  if (grade === "hard") intervalDays = Math.max(1, Math.round(intervalDays * 0.6));
  if (grade === "easy") intervalDays = Math.round(intervalDays * 1.3) || 1;
  return {
    easeFactor,
    intervalDays,
    repetitions,
    status: intervalDays >= MASTERED_DAYS ? "mastered" : repetitions >= 2 ? "review" : "learning",
    dueAt: new Date(now + intervalDays * DAY).toISOString(),
  };
}
