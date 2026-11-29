import { describe, expect, it } from "vitest";

import {
  duePauseAction,
  initialPauseState,
  LONG_PAUSE_MS,
  markPauseActionSent,
  pauseReducer,
  type PauseSignal,
  type PauseState,
} from "./pause-monitor";
import { computeSpeechMetrics, countWords } from "./speech-metrics";

const thresholds = { nudgeSeconds: 8, helpSeconds: 20 };
const run = (signals: PauseSignal[], state: PauseState = initialPauseState()) =>
  signals.reduce(pauseReducer, state);

/** Teacher asks a question from t=0 to t=2s. */
const asked = run([
  { type: "response_started", at: 0 },
  { type: "teacher_started", at: 100 },
  { type: "teacher_stopped", at: 2000 },
]);

describe("pause monitor", () => {
  it("never acts while the teacher speaks or a reply is being generated", () => {
    const speaking = run([{ type: "teacher_started", at: 0 }]);
    expect(duePauseAction(speaking, 60_000, thresholds)).toBeNull();
    const generating = run([{ type: "response_started", at: 0 }]);
    expect(duePauseAction(generating, 60_000, thresholds)).toBeNull();
  });

  it("nudges once after the nudge threshold, then offers help once", () => {
    expect(duePauseAction(asked, 2000 + 7999, thresholds)).toBeNull();
    expect(duePauseAction(asked, 2000 + 8000, thresholds)).toBe("nudge");

    let state = markPauseActionSent(asked, "nudge");
    expect(duePauseAction(state, 2000 + 9000, thresholds)).toBeNull();
    // The teacher says « Prenez votre temps » — the silence continues.
    state = run(
      [
        { type: "response_started", at: 10_100 },
        { type: "teacher_started", at: 10_200 },
        { type: "teacher_stopped", at: 11_000 },
      ],
      state,
    );
    expect(state.phase).toBe("awaiting_learner");
    expect(duePauseAction(state, 15_000, thresholds)).toBeNull();
    expect(duePauseAction(state, 2000 + 20_000, thresholds)).toBe("help");

    state = markPauseActionSent(state, "help");
    state = run(
      [
        { type: "teacher_started", at: 22_500 },
        { type: "teacher_stopped", at: 26_000 },
      ],
      state,
    );
    expect(duePauseAction(state, 120_000, thresholds)).toBeNull();
    expect(state.metrics).toMatchObject({ nudges: 1, helps: 1 });
  });

  it("does not interrupt natural pauses inside an answer, but measures them", () => {
    let state = run(
      [
        { type: "learner_started", at: 3500 },
        { type: "learner_stopped", at: 6000 },
      ],
      asked,
    );
    expect(state.phase).toBe("learner_paused");
    expect(duePauseAction(state, 60_000, thresholds)).toBeNull();
    state = run([{ type: "learner_started", at: 6000 + LONG_PAUSE_MS + 500 }], state);
    expect(state.metrics.longPauseCount).toBe(1);
    expect(state.metrics.longestPauseMs).toBe(LONG_PAUSE_MS + 500);
    // A short pause is not counted.
    state = run(
      [
        { type: "learner_stopped", at: 12_000 },
        { type: "learner_started", at: 13_000 },
      ],
      state,
    );
    expect(state.metrics.longPauseCount).toBe(1);
    expect(state.metrics.responseLatenciesMs).toEqual([1500]);
  });

  it("a new teacher question starts a fresh silence", () => {
    let state = markPauseActionSent(asked, "nudge");
    state = run(
      [
        { type: "learner_started", at: 12_000 },
        { type: "learner_stopped", at: 15_000 },
        { type: "response_started", at: 15_500 },
        { type: "teacher_started", at: 15_600 },
        { type: "teacher_stopped", at: 18_000 },
      ],
      state,
    );
    expect(duePauseAction(state, 18_000 + 8000, thresholds)).toBe("nudge");
  });

  it("a cancelled reply without audio returns to waiting for the learner", () => {
    const state = run([
      { type: "response_started", at: 0 },
      { type: "response_finished", at: 500 },
    ]);
    expect(state.phase).toBe("awaiting_learner");
    expect(duePauseAction(state, 500 + 8000, thresholds)).toBe("nudge");
  });

  it("accumulates the teacher's speaking time", () => {
    const state = run(
      [
        { type: "teacher_started", at: 20_000 },
        { type: "teacher_stopped", at: 23_000 },
      ],
      asked,
    );
    expect(state.metrics.teacherSpeakingMs).toBe(1900 + 3000);
  });
});

describe("speech metrics", () => {
  it("counts words the way a learner would", () => {
    expect(countWords("J’ai mangé une pomme, et toi ?")).toBe(6);
    expect(countWords("  ")).toBe(0);
  });

  it("derives speaking time, rate, latency and nudges", () => {
    const state = markPauseActionSent(asked, "nudge");
    const metrics = computeSpeechMetrics(
      [
        { role: "teacher", text: "Bonjour !", final: true, audioStartMs: null, audioEndMs: null },
        {
          role: "learner",
          text: "Je suis allé au marché avec ma sœur samedi matin",
          final: true,
          audioStartMs: 1000,
          audioEndMs: 7000,
        },
        {
          role: "learner",
          text: "Nous avons acheté des légumes",
          final: true,
          audioStartMs: 9000,
          audioEndMs: 13_000,
        },
        { role: "learner", text: "partial", final: false, audioStartMs: 14_000, audioEndMs: null },
      ],
      { ...state.metrics, responseLatenciesMs: [1500, 2500] },
    );
    expect(metrics).toEqual({
      studentSpeakingMs: 10_000,
      teacherSpeakingMs: 1900,
      studentTurns: 2,
      wordsSpoken: 15,
      wordsPerMinute: 90,
      longPauseCount: 0,
      longestPauseMs: null,
      avgResponseLatencyMs: 2000,
      nudgesGiven: 1,
    });
  });

  it("does not report a speaking rate for very short practice", () => {
    const metrics = computeSpeechMetrics(
      [{ role: "learner", text: "Oui", final: true, audioStartMs: 0, audioEndMs: 800 }],
      initialPauseState().metrics,
    );
    expect(metrics.wordsPerMinute).toBeNull();
    expect(metrics.avgResponseLatencyMs).toBeNull();
  });
});
