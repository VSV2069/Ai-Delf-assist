import type { PauseMetrics } from "./pause-monitor";

/** The subset of a transcript turn needed for speech metrics. */
export interface MetricTurn {
  role: "learner" | "teacher";
  text: string;
  final: boolean;
  audioStartMs: number | null;
  audioEndMs: number | null;
}

/** Mirrors `speech_analytics` (Day 3 schema). */
export interface SpeechMetrics {
  studentSpeakingMs: number;
  teacherSpeakingMs: number;
  studentTurns: number;
  wordsSpoken: number;
  /** Null when the learner spoke less than 10 s (too little to be meaningful). */
  wordsPerMinute: number | null;
  longPauseCount: number;
  longestPauseMs: number | null;
  avgResponseLatencyMs: number | null;
  nudgesGiven: number;
}

const MIN_MS_FOR_RATE = 10_000;

/** Words as a learner would count them (« j’ai » is one word). */
export function countWords(text: string): number {
  return text
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((word) => word.length > 0).length;
}

export function computeSpeechMetrics(
  turns: readonly MetricTurn[],
  pauses: PauseMetrics,
): SpeechMetrics {
  const learner = turns.filter((turn) => turn.role === "learner" && turn.final && turn.text.trim());
  const studentSpeakingMs = learner.reduce(
    (sum, turn) =>
      turn.audioStartMs !== null && turn.audioEndMs !== null
        ? sum + Math.max(0, turn.audioEndMs - turn.audioStartMs)
        : sum,
    0,
  );
  const wordsSpoken = learner.reduce((sum, turn) => sum + countWords(turn.text), 0);
  const latencies = pauses.responseLatenciesMs.filter((value) => value >= 0);
  return {
    studentSpeakingMs,
    teacherSpeakingMs: Math.round(pauses.teacherSpeakingMs),
    studentTurns: learner.length,
    wordsSpoken,
    wordsPerMinute:
      studentSpeakingMs >= MIN_MS_FOR_RATE
        ? Math.round((wordsSpoken / (studentSpeakingMs / 60_000)) * 10) / 10
        : null,
    longPauseCount: pauses.longPauseCount,
    longestPauseMs: pauses.longestPauseMs,
    avgResponseLatencyMs:
      latencies.length > 0
        ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
        : null,
    nudgesGiven: pauses.nudges + pauses.helps,
  };
}
