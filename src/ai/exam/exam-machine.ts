import type { ExamDefinition } from "@/exams";

/**
 * Exam flow (pure): briefing → listening (C2: the audio document, n times) →
 * preparation (when the test has one) → each task in order → finished. The client clock drives it; every transition records
 * stage timings, stored with the attempt.
 */
export type ExamPhase =
  | { kind: "briefing" }
  /** `play` counts from 1 up to the definition's `listenings`. */
  | { kind: "listening"; play: number; startedAt: number }
  | { kind: "preparation"; startedAt: number }
  | { kind: "stage"; index: number; startedAt: number }
  | { kind: "finished"; at: number };

export interface StageTiming {
  stageKey: string;
  startedAt: string;
  endedAt: string | null;
  /** Transcript position (turn sequence) where the task began, for evaluation. */
  fromSequence?: number;
}

export interface ExamState {
  phase: ExamPhase;
  preparation: { startedAt: string; endedAt: string | null } | null;
  stageTimings: StageTiming[];
}

export const initialExamState: ExamState = {
  phase: { kind: "briefing" },
  preparation: null,
  stageTimings: [],
};

const iso = (ms: number) => new Date(ms).toISOString();
const MINUTE = 60_000;

function closeCurrentStage(state: ExamState, now: number): StageTiming[] {
  return state.stageTimings.map((timing, index) =>
    index === state.stageTimings.length - 1 && timing.endedAt === null
      ? { ...timing, endedAt: iso(now) }
      : timing,
  );
}

function enterStage(
  state: ExamState,
  exam: ExamDefinition,
  index: number,
  now: number,
  fromSequence?: number,
): ExamState {
  const stage = exam.stages[index];
  if (!stage) return finishExam(state, now);
  const timing: StageTiming = { stageKey: stage.key, startedAt: iso(now), endedAt: null };
  if (fromSequence !== undefined) timing.fromSequence = fromSequence;
  return {
    ...state,
    phase: { kind: "stage", index, startedAt: now },
    stageTimings: [...closeCurrentStage(state, now), timing],
  };
}

function enterPreparation(
  state: ExamState,
  exam: ExamDefinition,
  now: number,
  fromSequence?: number,
): ExamState {
  if (exam.preparation.minutes > 0) {
    return {
      ...state,
      phase: { kind: "preparation", startedAt: now },
      preparation: { startedAt: iso(now), endedAt: null },
    };
  }
  return enterStage(state, exam, 0, now, fromSequence);
}

export function startExam(
  state: ExamState,
  exam: ExamDefinition,
  now: number,
  fromSequence?: number,
): ExamState {
  if (state.phase.kind !== "briefing") return state;
  if (exam.preparation.listenings > 0) {
    return { ...state, phase: { kind: "listening", play: 1, startedAt: now } };
  }
  return enterPreparation(state, exam, now, fromSequence);
}

/** One listening of the audio document ended: play it again, or start preparing. */
export function finishListening(state: ExamState, exam: ExamDefinition, now: number): ExamState {
  if (state.phase.kind !== "listening") return state;
  if (state.phase.play < exam.preparation.listenings) {
    return { ...state, phase: { kind: "listening", play: state.phase.play + 1, startedAt: now } };
  }
  return enterPreparation(state, exam, now);
}

/** Ends preparation (time up or "I'm ready") and starts task 1. */
export function finishPreparation(
  state: ExamState,
  exam: ExamDefinition,
  now: number,
  fromSequence?: number,
): ExamState {
  if (state.phase.kind !== "preparation") return state;
  return enterStage(
    {
      ...state,
      preparation: state.preparation ? { ...state.preparation, endedAt: iso(now) } : null,
    },
    exam,
    0,
    now,
    fromSequence,
  );
}

export function nextStage(
  state: ExamState,
  exam: ExamDefinition,
  now: number,
  fromSequence?: number,
): ExamState {
  if (state.phase.kind !== "stage") return state;
  return enterStage(state, exam, state.phase.index + 1, now, fromSequence);
}

export function finishExam(state: ExamState, now: number): ExamState {
  if (state.phase.kind === "finished") return state;
  return {
    ...state,
    phase: { kind: "finished", at: now },
    preparation:
      state.preparation && state.preparation.endedAt === null
        ? { ...state.preparation, endedAt: iso(now) }
        : state.preparation,
    stageTimings: closeCurrentStage(state, now),
  };
}

export interface ExamClock {
  /** Preparation time left (ms), when preparing. */
  preparationRemainingMs: number | null;
  stageElapsedMs: number | null;
  stageMinMs: number | null;
  stageMaxMs: number | null;
  /** The candidate may move on (minimum duration reached). */
  canAdvance: boolean;
  /** Time is up for this phase: the client should move on now. */
  mustAdvance: boolean;
  /** Share of the planned speaking time done (0–1). */
  progress: number;
}

export function examClock(state: ExamState, exam: ExamDefinition, now: number): ExamClock {
  const totalMax = exam.stages.reduce((sum, stage) => sum + stage.duration.max, 0) * MINUTE;
  const doneBefore = (index: number) =>
    exam.stages.slice(0, index).reduce((sum, stage) => sum + stage.duration.max, 0) * MINUTE;
  const base: ExamClock = {
    preparationRemainingMs: null,
    stageElapsedMs: null,
    stageMinMs: null,
    stageMaxMs: null,
    canAdvance: false,
    mustAdvance: false,
    progress: 0,
  };
  switch (state.phase.kind) {
    case "briefing":
    case "listening":
      return base;
    case "finished":
      return { ...base, progress: 1 };
    case "preparation": {
      const remaining = Math.max(
        0,
        exam.preparation.minutes * MINUTE - (now - state.phase.startedAt),
      );
      return {
        ...base,
        preparationRemainingMs: remaining,
        canAdvance: true,
        mustAdvance: remaining === 0,
      };
    }
    case "stage": {
      const stage = exam.stages[state.phase.index]!;
      const elapsed = Math.max(0, now - state.phase.startedAt);
      const minMs = stage.duration.min * MINUTE;
      const maxMs = stage.duration.max * MINUTE;
      return {
        ...base,
        stageElapsedMs: elapsed,
        stageMinMs: minMs,
        stageMaxMs: maxMs,
        canAdvance: elapsed >= minMs,
        mustAdvance: elapsed >= maxMs,
        progress: Math.min(
          1,
          (doneBefore(state.phase.index) + Math.min(elapsed, maxMs)) / totalMax,
        ),
      };
    }
  }
}

/** "mm:ss" for countdowns and stage timers. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
