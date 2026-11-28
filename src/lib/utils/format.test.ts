import { describe, expect, it } from "vitest";

import { daysUntil, formatDuration, frenchTypography } from "./format";

describe("formatDuration", () => {
  it.each([
    [0, "0 min"],
    [29, "0 min"],
    [90, "2 min"],
    [3600, "1 h"],
    [3900, "1 h 05 min"],
    [-5, "0 min"],
  ])("%i seconds → %s", (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});

describe("daysUntil", () => {
  it("counts calendar days", () => {
    const now = new Date("2026-11-28T22:00:00Z");
    expect(daysUntil("2026-11-29", now)).toBe(1);
    expect(daysUntil("2026-11-28", now)).toBe(0);
    expect(daysUntil("2026-11-20", now)).toBe(-8);
  });
});

describe("frenchTypography", () => {
  it("keeps punctuation attached to the previous word", () => {
    expect(frenchTypography("Imparfait ou passé composé ?")).toBe("Imparfait ou passé composé ?");
    expect(frenchTypography("« Bonjour ! »")).toBe("« Bonjour ! »");
  });
});
