import { describe, expect, it } from "vitest";

import { isCorrectTypedAnswer, normalizeAnswer, scoreLabel } from "./answers";

describe("typed answers", () => {
  it("forgives typography but not accents or letters", () => {
    expect(normalizeAnswer("  Je SUIS  allée. ")).toBe("je suis allée");
    expect(isCorrectTypedAnswer("j’ai", "j'ai")).toBe(true);
    expect(isCorrectTypedAnswer("Petite!", "petite")).toBe(true);
    expect(isCorrectTypedAnswer("petit", "petite")).toBe(false);
    expect(isCorrectTypedAnswer("allee", "allée")).toBe(false);
    expect(isCorrectTypedAnswer("", "petite")).toBe(false);
  });

  it("accepts listed alternatives", () => {
    expect(isCorrectTypedAnswer("du", "de la", ["du"])).toBe(true);
    expect(scoreLabel(3, 5)).toBe("3 / 5 correct");
  });
});
