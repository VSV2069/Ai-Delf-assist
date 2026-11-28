import { describe, expect, it } from "vitest";

import {
  CEFR_LEVELS,
  CEFR_LEVEL_INFO,
  cefrRank,
  compareCefr,
  isCefrLevel,
  levelsAbove,
} from "./cefr";

describe("CEFR domain", () => {
  it("lists the six levels in ascending order", () => {
    expect(CEFR_LEVELS).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
    expect(CEFR_LEVELS.map(cefrRank)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("maps every level to the right diploma", () => {
    expect(CEFR_LEVEL_INFO.B1.diploma).toBe("DELF B1");
    expect(CEFR_LEVEL_INFO.C1.diploma).toBe("DALF C1");
    for (const level of CEFR_LEVELS) {
      expect(CEFR_LEVEL_INFO[level].level).toBe(level);
    }
  });

  it("validates unknown input", () => {
    expect(isCefrLevel("B2")).toBe(true);
    expect(isCefrLevel("b2")).toBe(false);
    expect(isCefrLevel("D1")).toBe(false);
    expect(isCefrLevel(undefined)).toBe(false);
  });

  it("compares and lists higher levels", () => {
    expect(compareCefr("A2", "B1")).toBeLessThan(0);
    expect(compareCefr("C2", "C2")).toBe(0);
    expect(levelsAbove("B2")).toEqual(["C1", "C2"]);
    expect(levelsAbove("C2")).toEqual([]);
  });
});
