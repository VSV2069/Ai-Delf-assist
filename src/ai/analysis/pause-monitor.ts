/**
 * Client-side pause monitor (pure). It is fed with speaking signals derived
 * from realtime events and tells the classroom when a gentle nudge or an
 * offer of help is due. No audio is involved: only event timestamps.
 *
 * Rules (docs/AI_SYSTEM.md §3):
 * - nothing happens while the teacher speaks or a reply is being generated;
 * - natural pauses inside the learner's answer are measured, never interrupted;
 * - in one silence: at most one nudge, then at most one offer of help;
 * - the teacher's reply to our own nudge does not restart the silence.
 */

/** A pause inside the learner's answer longer than this is counted as "long". */
export const LONG_PAUSE_MS = 3000;

export type PausePhase =
  | "idle"
  | "responding"
  | "teacher_speaking"
  | "awaiting_learner"
  | "learner_speaking"
  | "learner_paused";

export type PauseAction = "nudge" | "help";

export type PauseSignal =
  | { type: "response_started"; at: number }
  | { type: "response_finished"; at: number }
  | { type: "teacher_started"; at: number }
  | { type: "teacher_stopped"; at: number }
  | { type: "learner_started"; at: number }
  | { type: "learner_stopped"; at: number };

export interface PauseMetrics {
  longPauseCount: number;
  longestPauseMs: number | null;
  /** Teacher stops → learner starts, per answer. */
  responseLatenciesMs: number[];
  teacherSpeakingMs: number;
  nudges: number;
  helps: number;
}

export interface PauseState {
  phase: PausePhase;
  /** When the current phase began. */
  since: number;
  /** Start of the current silence episode (survives our own nudges). */
  silenceStart: number | null;
  nudged: boolean;
  helped: boolean;
  /** An action we sent and whose reply is still in progress. */
  pendingAction: PauseAction | null;
  teacherStartedAt: number | null;
  metrics: PauseMetrics;
}

export interface PauseThresholds {
  nudgeSeconds: number;
  helpSeconds: number;
}

export function initialPauseState(at = 0): PauseState {
  return {
    phase: "idle",
    since: at,
    silenceStart: null,
    nudged: false,
    helped: false,
    pendingAction: null,
    teacherStartedAt: null,
    metrics: {
      longPauseCount: 0,
      longestPauseMs: null,
      responseLatenciesMs: [],
      teacherSpeakingMs: 0,
      nudges: 0,
      helps: 0,
    },
  };
}

function startSilence(state: PauseState, at: number): PauseState {
  // The reply to our own nudge/help continues the same silence episode.
  if (state.pendingAction && state.silenceStart !== null) {
    return { ...state, phase: "awaiting_learner", since: at, pendingAction: null };
  }
  return {
    ...state,
    phase: "awaiting_learner",
    since: at,
    silenceStart: at,
    nudged: false,
    helped: false,
    pendingAction: null,
  };
}

export function pauseReducer(state: PauseState, signal: PauseSignal): PauseState {
  const { at } = signal;
  switch (signal.type) {
    case "response_started":
      return state.phase === "teacher_speaking"
        ? state
        : { ...state, phase: "responding", since: at };

    case "teacher_started":
      return state.phase === "teacher_speaking"
        ? state
        : { ...state, phase: "teacher_speaking", since: at, teacherStartedAt: at };

    case "teacher_stopped": {
      const spoke = state.teacherStartedAt !== null ? Math.max(0, at - state.teacherStartedAt) : 0;
      const next = {
        ...state,
        teacherStartedAt: null,
        metrics: { ...state.metrics, teacherSpeakingMs: state.metrics.teacherSpeakingMs + spoke },
      };
      return state.phase === "teacher_speaking" ? startSilence(next, at) : next;
    }

    case "response_finished":
      // A reply that produced no audio (e.g. cancelled before playback).
      return state.phase === "responding" ? startSilence(state, at) : state;

    case "learner_started": {
      const metrics = { ...state.metrics };
      if (state.phase === "awaiting_learner" && state.silenceStart !== null) {
        metrics.responseLatenciesMs = [...metrics.responseLatenciesMs, at - state.silenceStart];
      }
      if (state.phase === "learner_paused") {
        const gap = at - state.since;
        if (gap > LONG_PAUSE_MS) {
          metrics.longPauseCount += 1;
          metrics.longestPauseMs = Math.max(metrics.longestPauseMs ?? 0, gap);
        }
      }
      return {
        ...state,
        phase: "learner_speaking",
        since: at,
        silenceStart: null,
        nudged: false,
        helped: false,
        pendingAction: null,
        metrics,
      };
    }

    case "learner_stopped":
      return state.phase === "learner_speaking"
        ? { ...state, phase: "learner_paused", since: at }
        : state;
  }
}

/** The action due now, if any. Only while waiting for the learner to answer. */
export function duePauseAction(
  state: PauseState,
  now: number,
  thresholds: PauseThresholds,
): PauseAction | null {
  if (state.phase !== "awaiting_learner" || state.silenceStart === null || state.pendingAction) {
    return null;
  }
  const elapsed = now - state.silenceStart;
  if (!state.helped && elapsed >= thresholds.helpSeconds * 1000) return "help";
  if (!state.nudged && !state.helped && elapsed >= thresholds.nudgeSeconds * 1000) return "nudge";
  return null;
}

/** Records that the classroom sent `action`; the teacher's reply follows. */
export function markPauseActionSent(state: PauseState, action: PauseAction): PauseState {
  return {
    ...state,
    pendingAction: action,
    nudged: true,
    helped: state.helped || action === "help",
    metrics: {
      ...state.metrics,
      nudges: state.metrics.nudges + (action === "nudge" ? 1 : 0),
      helps: state.metrics.helps + (action === "help" ? 1 : 0),
    },
  };
}
