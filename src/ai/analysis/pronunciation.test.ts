import { describe, expect, it } from "vitest";

import {
  pronunciationInstructions,
  PRONUNCIATION_VERSION,
  validatePronunciation,
} from "./pronunciation";

/** Synthetic learner turns written for these tests. */
const turns = [
  { role: "teacher" as const, text: "Qu’avez-vous mangé ?" },
  {
    role: "learner" as const,
    text: "J’ai mangé du pain et un bon vin rouge.",
    lowConfidenceSpans: [],
  },
];

describe("pronunciation impressions", () => {
  it("asks for a few labelled observations, never a score", () => {
    expect(PRONUNCIATION_VERSION).toMatch(/^pron-/);
    const text = pronunciationInstructions("A2", "en");
    expect(text).toContain("Do not speak.");
    expect(text).toContain("No scores, no grades, no comments on accent origin");
    expect(text).toContain("nasal_vowels");
    expect(text).toContain("simple English");
    expect(pronunciationInstructions("B1", "fr")).toContain("simple French");
  });

  it("keeps observations about words the learner said, at most three", () => {
    const reply = `Voici : ${JSON.stringify({
      observations: [
        { word: "vin", focus: "nasal_vowels", tip: "Keep the n silent: nasal vowel." },
        { word: "rouge", focus: "r", tip: "Gargle the r lightly at the back." },
        { word: "croissant", focus: "r", tip: "Never said — dropped." },
        { word: "Vin", focus: "nasal_vowels", tip: "Duplicate — dropped." },
        { word: "pain", focus: "made_up", tip: "Unknown focus becomes other." },
        { word: "du", focus: "u_ou", tip: "Fourth — over the limit." },
      ],
      overall: "Very clear overall.",
    })}`;
    expect(validatePronunciation(reply, turns)).toEqual({
      observations: [
        { word: "vin", focus: "nasal_vowels", tip: "Keep the n silent: nasal vowel." },
        { word: "rouge", focus: "r", tip: "Gargle the r lightly at the back." },
        { word: "pain", focus: "other", tip: "Unknown focus becomes other." },
      ],
      overall: "Very clear overall.",
    });
  });

  it("rejects replies that are not the expected JSON", () => {
    expect(validatePronunciation("Your pronunciation is 8/10!", turns)).toBeNull();
    expect(validatePronunciation('{"score": 8}', turns)).toBeNull();
    expect(validatePronunciation('{"observations": []}', turns)).toEqual({
      observations: [],
      overall: null,
    });
  });
});
