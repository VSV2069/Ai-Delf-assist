import { describe, expect, it } from "vitest";

import { learnerLogprobs } from "../../../tests/fixtures/realtime/conversation";

import { analyzeTranscriptConfidence, overlapsLowConfidence } from "./logprobs";

const transcript = "Je suis allé au marché";

describe("analyzeTranscriptConfidence", () => {
  it("groups tokens into words and decodes split multi-byte characters", () => {
    const result = analyzeTranscriptConfidence(transcript, learnerLogprobs)!;
    expect(result.words.map((word) => word.text)).toEqual(["Je", "suis", "allé", "au", "marché"]);
    const alle = result.words[2]!;
    expect(alle).toMatchObject({ start: 8, end: 12 });
    expect(alle.confidence).toBeCloseTo(Math.exp(-0.05));
  });

  it("flags low-confidence words as character spans", () => {
    const result = analyzeTranscriptConfidence(transcript, learnerLogprobs)!;
    expect(result.lowConfidenceSpans).toEqual([
      { start: 13, end: 15, text: "au", confidence: expect.closeTo(Math.exp(-1.6), 5) },
    ]);
    expect(transcript.slice(13, 15)).toBe("au");
    expect(result.average).toBeGreaterThan(0.5);
    expect(result.average).toBeLessThan(1);
  });

  it("merges adjacent uncertain words into one span", () => {
    const tokens = [
      { token: "Il", logprob: -0.01, bytes: [73, 108] },
      { token: " fait", logprob: -1.2, bytes: [32, 102, 97, 105, 116] },
      { token: " beau", logprob: -2, bytes: [32, 98, 101, 97, 117] },
    ];
    const result = analyzeTranscriptConfidence("Il fait beau", tokens)!;
    expect(result.lowConfidenceSpans).toEqual([
      { start: 3, end: 12, text: "fait beau", confidence: expect.closeTo(Math.exp(-2), 5) },
    ]);
  });

  it("returns null when no logprobs were sent (confidence unknown)", () => {
    expect(analyzeTranscriptConfidence(transcript, null)).toBeNull();
    expect(analyzeTranscriptConfidence(transcript, [])).toBeNull();
  });

  it("keeps words it cannot locate without inventing offsets", () => {
    const result = analyzeTranscriptConfidence("Bonjour", [
      { token: "Salut", logprob: -3, bytes: [83, 97, 108, 117, 116] },
    ])!;
    expect(result.words[0]).toMatchObject({ text: "Salut", start: null, end: null });
    expect(result.lowConfidenceSpans).toEqual([]);
  });
});

describe("overlapsLowConfidence", () => {
  it("detects overlap with uncertain spans", () => {
    const result = analyzeTranscriptConfidence(transcript, learnerLogprobs);
    expect(overlapsLowConfidence(result, 13, 22)).toBe(true); // "au marché"
    expect(overlapsLowConfidence(result, 0, 7)).toBe(false); // "Je suis"
    expect(overlapsLowConfidence(null, 0, 7)).toBe(false);
  });
});
