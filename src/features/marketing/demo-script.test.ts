import { describe, expect, it } from "vitest";

import { DEMO_SCRIPT, insightsUpTo, metricsAt } from "./demo-script";

describe("demo script", () => {
  it("has unique step ids and starts with the teacher", () => {
    const ids = DEMO_SCRIPT.map((step) => step.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEMO_SCRIPT[0]?.speaker).toBe("teacher");
  });

  it("only attaches corrections and vocabulary insights to the learner's own words", () => {
    for (const step of DEMO_SCRIPT) {
      for (const insight of step.insights ?? []) {
        if (insight.type === "correction" || insight.type === "vocabulary") {
          expect(step.speaker).toBe("student");
          expect(step.text).toContain(insight.original);
        }
      }
    }
  });

  it("never lets speaking metrics go backwards", () => {
    for (let index = 1; index < DEMO_SCRIPT.length; index++) {
      const previous = DEMO_SCRIPT[index - 1]!.metrics;
      const current = DEMO_SCRIPT[index]!.metrics;
      expect(current.speakingSeconds).toBeGreaterThanOrEqual(previous.speakingSeconds);
      expect(current.longPauses).toBeGreaterThanOrEqual(previous.longPauses);
    }
  });

  it("returns insights newest first and metrics for the current step", () => {
    expect(insightsUpTo(0)).toEqual([]);
    const all = insightsUpTo(DEMO_SCRIPT.length);
    expect(all[0]?.type).toBe("strength");
    expect(all.at(-1)?.type).toBe("correction");
    expect(metricsAt(0)).toEqual({ speakingSeconds: 0, wordsPerMinute: null, longPauses: 0 });
    expect(metricsAt(99)).toEqual(DEMO_SCRIPT.at(-1)?.metrics);
  });
});
