import { describe, expect, it } from "vitest";

import { getExam, getScenarios } from "@/exams";

import {
  examClock,
  finishExam,
  finishListening,
  finishPreparation,
  formatClock,
  initialExamState,
  nextStage,
  startExam,
} from "./exam-machine";
import {
  buildExamPlan,
  composeExamInstructions,
  EXAM_END_NOTE,
  EXAM_ENGINE_VERSION,
  stageStartNote,
} from "./instructions";

const b1 = getExam("delf_b1");
const c2 = getExam("dalf_c2");
const scenario = getScenarios("delf_b1")[0]!;
const MIN = 60_000;

describe("examiner instructions", () => {
  const instructions = composeExamInstructions(b1, scenario, "Marie Dupont");

  it("matches the reviewed reference prompt (DELF B1, first scenario)", () => {
    expect(instructions).toMatchSnapshot();
  });

  it("keeps the examiner neutral: no praise, corrections or hints", () => {
    expect(instructions).toContain("Never praise");
    expect(instructions).toContain("Never correct mistakes");
    expect(instructions).toContain("Never give hints");
    expect(instructions).toContain("not an official France Éducation international examiner");
    expect(instructions).toContain("Never announce a score");
  });

  it("contains each task with its material", () => {
    expect(instructions).toContain("Task 1 — Entretien dirigé (2–3 min)");
    expect(instructions).toContain("Task 2 — Exercice en interaction");
    expect(instructions).toContain("The flatmate, who really wants the dog");
    expect(instructions).toContain("Le télétravail : liberté ou isolement ?");
    expect(instructions).toContain("« Marie »");
  });

  it("works for every level and scenario", () => {
    for (const code of [
      "delf_a1",
      "delf_a2",
      "delf_b1",
      "delf_b2",
      "dalf_c1",
      "dalf_c2",
    ] as const) {
      for (const item of getScenarios(code)) {
        const text = composeExamInstructions(getExam(code), item);
        expect(text.length, `${code}/${item.key}`).toBeGreaterThan(1000);
        expect(text).not.toContain("undefined");
      }
    }
  });

  it("announces tasks 2 and 3 neutrally and ends without comment", () => {
    expect(stageStartNote(b1, 0)).toBeNull();
    expect(stageStartNote(b1, 1)).toContain("« Merci. Passons à la deuxième partie. »");
    expect(stageStartNote(b1, 1)).toContain("start playing your role");
    expect(stageStartNote(b1, 2)).toContain("listen without interrupting");
    expect(stageStartNote(b1, 3)).toBeNull();
    expect(EXAM_END_NOTE).toContain("Do not comment on their performance");
  });

  it("builds a patient examiner plan", () => {
    const plan = buildExamPlan(b1, scenario, { pauses: { nudgeSeconds: 8, helpSeconds: 20 } });
    expect(plan).toMatchObject({
      language: "fr",
      turnDetection: { type: "semantic", eagerness: "low" },
      pauses: { nudgeSeconds: 10, helpSeconds: 25 },
      engineVersion: EXAM_ENGINE_VERSION,
    });
  });
});

describe("exam machine", () => {
  it("plays the C2 audio document twice before preparation", () => {
    expect(c2.preparation.listenings).toBe(2);
    let state = startExam(initialExamState, c2, 0);
    expect(state.phase).toEqual({ kind: "listening", play: 1, startedAt: 0 });
    expect(examClock(state, c2, 5 * MIN)).toMatchObject({ mustAdvance: false, progress: 0 });
    state = finishListening(state, c2, 3 * MIN);
    expect(state.phase).toEqual({ kind: "listening", play: 2, startedAt: 3 * MIN });
    state = finishListening(state, c2, 6 * MIN);
    expect(state.phase).toEqual({ kind: "preparation", startedAt: 6 * MIN });
    expect(examClock(state, c2, 6 * MIN).preparationRemainingMs).toBe(60 * MIN);
    // Only the listening phase reacts.
    expect(finishListening(state, c2, 7 * MIN)).toBe(state);
    // Levels without an audio document go straight to preparation.
    expect(startExam(initialExamState, b1, 0).phase.kind).toBe("preparation");
  });

  it("records where each task begins in the transcript, for evaluation", () => {
    let state = startExam(initialExamState, b1, 0);
    state = finishPreparation(state, b1, MIN, 1);
    state = nextStage(state, b1, 3 * MIN, 7);
    expect(state.stageTimings.map((timing) => timing.fromSequence)).toEqual([1, 7]);
    // Without a position, timings stay as before.
    expect(nextStage(state, b1, 6 * MIN).stageTimings.at(-1)).not.toHaveProperty("fromSequence");
  });

  it("runs briefing → preparation → three tasks → finished and records timings", () => {
    let state = startExam(initialExamState, b1, 0);
    expect(state.phase).toEqual({ kind: "preparation", startedAt: 0 });
    expect(examClock(state, b1, 4 * MIN).preparationRemainingMs).toBe(6 * MIN);
    expect(examClock(state, b1, 10 * MIN).mustAdvance).toBe(true);

    state = finishPreparation(state, b1, 9 * MIN);
    expect(state.phase).toEqual({ kind: "stage", index: 0, startedAt: 9 * MIN });
    const clock = examClock(state, b1, 9 * MIN + 1 * MIN);
    expect(clock).toMatchObject({ canAdvance: false, mustAdvance: false });
    expect(examClock(state, b1, 9 * MIN + 2 * MIN).canAdvance).toBe(true);
    expect(examClock(state, b1, 9 * MIN + 3 * MIN).mustAdvance).toBe(true);

    state = nextStage(state, b1, 12 * MIN);
    state = nextStage(state, b1, 16 * MIN);
    expect(state.phase).toMatchObject({ kind: "stage", index: 2 });
    state = nextStage(state, b1, 22 * MIN);
    expect(state.phase).toEqual({ kind: "finished", at: 22 * MIN });
    expect(state.preparation).toEqual({
      startedAt: new Date(0).toISOString(),
      endedAt: new Date(9 * MIN).toISOString(),
    });
    expect(state.stageTimings.map((timing) => [timing.stageKey, timing.endedAt !== null])).toEqual([
      ["entretien_dirige", true],
      ["exercice_interaction", true],
      ["point_de_vue", true],
    ]);
  });

  it("can finish early and closes the open stage", () => {
    let state = finishPreparation(startExam(initialExamState, b1, 0), b1, 1000);
    state = finishExam(state, 5000);
    expect(state.phase.kind).toBe("finished");
    expect(state.stageTimings[0]?.endedAt).toBe(new Date(5000).toISOString());
    expect(finishExam(state, 9000)).toBe(state);
  });

  it("ignores transitions that don't apply", () => {
    expect(nextStage(initialExamState, b1, 0)).toBe(initialExamState);
    expect(finishPreparation(initialExamState, b1, 0)).toBe(initialExamState);
  });

  it("reports progress across tasks", () => {
    const state = nextStage(
      finishPreparation(startExam(initialExamState, b1, 0), b1, 0),
      b1,
      3 * MIN,
    );
    // Task 1 (3 min max) done of 14 min planned, plus 1 min into task 2.
    expect(examClock(state, b1, 4 * MIN).progress).toBeCloseTo(4 / 14);
  });

  it("formats clocks", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(9 * MIN + 5000)).toBe("09:05");
  });
});
