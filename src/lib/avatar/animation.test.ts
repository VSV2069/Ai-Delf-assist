import { describe, expect, it } from "vitest";

import {
  BLINK_MS,
  blinkClosure,
  idleHeadPose,
  mouthTarget,
  nextBlinkDelay,
  rmsLevel,
  smoothMouth,
} from "./animation";

describe("avatar animation", () => {
  it("measures the voice level", () => {
    expect(rmsLevel(new Uint8Array(32).fill(128))).toBe(0);
    expect(rmsLevel(Uint8Array.from({ length: 32 }, (_, i) => (i % 2 ? 255 : 1)))).toBeGreaterThan(
      0.9,
    );
    expect(rmsLevel([])).toBe(0);
  });

  it("keeps the mouth closed in silence and opens it with the voice", () => {
    expect(mouthTarget(0)).toBe(0);
    expect(mouthTarget(0.01)).toBe(0);
    expect(mouthTarget(0.08)).toBeGreaterThan(0.3);
    expect(mouthTarget(1)).toBe(1);
    expect(mouthTarget(Number.NaN)).toBe(0);
  });

  it("opens fast and closes more slowly", () => {
    const opening = smoothMouth(0, 1, 16);
    const closing = 1 - smoothMouth(1, 0, 16);
    expect(opening).toBeGreaterThan(closing);
    expect(smoothMouth(0.4, 0.4, 16)).toBeCloseTo(0.4);
    expect(smoothMouth(0, 1, 0)).toBe(0);
  });

  it("blinks naturally", () => {
    expect(nextBlinkDelay(0)).toBe(2500);
    expect(nextBlinkDelay(1)).toBe(6000);
    expect(blinkClosure(0)).toBe(0);
    expect(blinkClosure(BLINK_MS / 2)).toBe(1);
    expect(blinkClosure(BLINK_MS + 1)).toBe(0);
  });

  it("does not move the head when motion should be reduced", () => {
    expect(idleHeadPose(12_345, true)).toEqual({ yaw: 0, pitch: 0, roll: 0 });
    const pose = idleHeadPose(12_345, false);
    expect(Math.abs(pose.yaw)).toBeLessThanOrEqual(0.08);
  });
});
