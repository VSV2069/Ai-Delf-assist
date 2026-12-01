import { describe, expect, it } from "vitest";

import { rms, VoiceActivityDetector } from "./voice-activity";

const block = (level: number) => new Float32Array(2048).fill(level);
const MS = 2048 / 48; // one 2048-sample block at 48 kHz ≈ 42.7 ms

describe("VoiceActivityDetector", () => {
  it("measures loudness", () => {
    expect(rms(block(0.5))).toBeCloseTo(0.5);
    expect(rms(new Float32Array(0))).toBe(0);
  });

  it("starts after sustained speech, not on a single click", () => {
    const vad = new VoiceActivityDetector();
    expect(vad.push(block(0.2), MS)).toBeNull();
    expect(vad.push(block(0), MS)).toBeNull(); // a click
    const results = [1, 2, 3, 4, 5].map(() => vad.push(block(0.1), MS));
    expect(results).toContain("started");
    expect(vad.isSpeaking).toBe(true);
  });

  it("keeps a thinking pause inside the answer and stops after a long silence", () => {
    const vad = new VoiceActivityDetector();
    for (let index = 0; index < 6; index++) vad.push(block(0.1), MS);
    // 1 s pause to find a word: still speaking.
    for (let index = 0; index < 23; index++) expect(vad.push(block(0.001), MS)).toBeNull();
    expect(vad.push(block(0.1), MS)).toBeNull();
    // 1.5 s of silence: the answer is over.
    const results = Array.from({ length: 40 }, () => vad.push(block(0.001), MS));
    expect(results.filter(Boolean)).toEqual(["stopped"]);
    expect(vad.isSpeaking).toBe(false);
  });
});
