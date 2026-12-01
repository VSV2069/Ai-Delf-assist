import { describe, expect, it } from "vitest";

import {
  base64ToBytes,
  bytesToBase64,
  encodeMicrophoneChunk,
  floatToPcm16,
  isWav,
  pcm16ToFloat,
  pcm16ToWav,
  resample,
} from "./pcm";

describe("resample", () => {
  it("downsamples 48 kHz to 16 kHz by averaging", () => {
    const input = Float32Array.from([0, 0.3, 0.6, 1, 1, 1]);
    expect(Array.from(resample(input, 48_000, 16_000))).toEqual([
      expect.closeTo(0.3, 5),
      expect.closeTo(1, 5),
    ]);
  });

  it("handles non-integer ratios (44.1 kHz)", () => {
    const input = new Float32Array(441).fill(0.5);
    const output = resample(input, 44_100, 16_000);
    expect(output.length).toBe(160);
    expect(output.every((sample) => Math.abs(sample - 0.5) < 1e-6)).toBe(true);
  });

  it("upsamples by linear interpolation and keeps equal rates as is", () => {
    expect(Array.from(resample(Float32Array.from([0, 1]), 8000, 16_000))).toEqual([0, 0.5, 1, 1]);
    const same = Float32Array.from([1, 2]);
    expect(resample(same, 16_000, 16_000)).toBe(same);
  });
});

describe("PCM16 conversion", () => {
  it("round-trips through little-endian 16-bit PCM", () => {
    const samples = Float32Array.from([0, 0.5, -0.5, 1, -1, 2]);
    const bytes = floatToPcm16(samples);
    expect(bytes.length).toBe(12);
    // Little-endian: 0.5 → 0x3fff → ff 3f
    expect(Array.from(bytes.subarray(2, 4))).toEqual([0xff, 0x3f]);
    const back = pcm16ToFloat(bytes);
    expect(back[1]).toBeCloseTo(0.5, 3);
    expect(back[2]).toBeCloseTo(-0.5, 3);
    expect(back[5]).toBeCloseTo(1, 3); // clamped
  });

  it("round-trips base64", () => {
    const bytes = Uint8Array.from([0, 1, 2, 250, 255]);
    expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes));
  });

  it("encodes a microphone block to base64 16 kHz PCM", () => {
    const block = new Float32Array(2048);
    const encoded = encodeMicrophoneChunk(block, 48_000, 16_000);
    expect(base64ToBytes(encoded).length).toBe(Math.floor(2048 / 3) * 2);
  });
});

describe("WAV", () => {
  it("wraps PCM in a RIFF/WAVE header", () => {
    const pcm = new Uint8Array(100);
    const wav = pcm16ToWav(pcm, 24_000);
    expect(wav.length).toBe(144);
    expect(isWav(wav)).toBe(true);
    expect(isWav(pcm)).toBe(false);
    const view = new DataView(wav.buffer);
    expect(view.getUint32(24, true)).toBe(24_000);
    expect(view.getUint32(40, true)).toBe(100);
  });
});
