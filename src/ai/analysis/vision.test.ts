import { describe, expect, it } from "vitest";

import {
  addSample,
  EMPTY_TALLY,
  frameFeatures,
  NO_FACE,
  summarize,
  visionObservations,
  visionSummarySchema,
  type Point,
} from "./vision";

/** A synthetic 478-point face: a box with eyes, irises, nose and lips placed by hand. */
function face(
  options: {
    box?: [number, number, number, number];
    nose?: number;
    iris?: number;
    lips?: number;
  } = {},
): Point[] {
  const [x0, y0, x1, y1] = options.box ?? [0.35, 0.25, 0.65, 0.75];
  const w = x1 - x0;
  const h = y1 - y0;
  const points: Point[] = Array.from({ length: 478 }, (_, index) => ({
    x: x0 + ((index % 10) / 9) * w,
    y: y0 + ((index % 7) / 6) * h,
  }));
  const at = (index: number, x: number, y: number) =>
    (points[index] = { x: x0 + x * w, y: y0 + y * h });
  at(1, options.nose ?? 0.5, 0.55); // nose tip
  at(13, 0.5, 0.72); // upper lip
  at(14, 0.5, 0.72 + (options.lips ?? 0)); // lower lip
  at(33, 0.2, 0.4); // right eye outer
  at(133, 0.4, 0.4); // right eye inner
  at(362, 0.6, 0.4); // left eye inner
  at(263, 0.8, 0.4); // left eye outer
  const iris = options.iris ?? 0.5;
  at(468, 0.2 + iris * 0.2, 0.4);
  at(473, 0.6 + iris * 0.2, 0.4);
  return points;
}

describe("frame features", () => {
  it("reads presence, framing, approximate head turn and gaze from geometry only", () => {
    expect(frameFeatures(undefined)).toEqual(NO_FACE);
    expect(frameFeatures(face())).toMatchObject({
      face: true,
      partlyOut: false,
      headTurned: false,
      eyesAway: false,
      mouthOpening: 0,
    });
    expect(frameFeatures(face({ box: [0, 0.2, 0.3, 0.7] })).partlyOut).toBe(true);
    expect(frameFeatures(face({ nose: 0.85 })).headTurned).toBe(true);
    expect(frameFeatures(face({ iris: 0.05 })).eyesAway).toBe(true);
    expect(frameFeatures(face({ lips: 0.1 })).mouthOpening).toBeCloseTo(0.1, 5);
  });
});

describe("aggregation and observations", () => {
  it("summarises shares and writes neutral sentences", () => {
    let tally = EMPTY_TALLY;
    for (let i = 0; i < 30; i++) {
      const visible = i < 24; // 20 % out of frame
      const features = visible
        ? frameFeatures(face({ nose: i < 12 ? 0.85 : 0.5, lips: i % 2 ? 0.08 : 0 }))
        : NO_FACE;
      tally = addSample(tally, features, i >= 10 && i < 24);
    }
    const summary = summarize(tally)!;
    expect(visionSummarySchema.parse(summary)).toEqual({
      version: 1,
      measuredSeconds: 15,
      inFramePercent: 80,
      partlyOutPercent: 0,
      awayFromScreenPercent: 50,
      mouthMovementWhileSpeakingPercent: 100,
    });
    const notes = visionObservations(summary);
    expect(notes).toEqual([
      "Your face was outside the camera frame for about 20 % of the measured time.",
      "You were turned away from the screen for about 50 % of the time (approximate).",
    ]);
    // Neutral wording only — nothing about feelings, attention or personality.
    expect(notes.join(" ")).not.toMatch(/nervous|confident|bored|attentive|happy|sad|focus|engag/i);
  });

  it("needs enough samples, and enough speech for the lip note", () => {
    let tally = EMPTY_TALLY;
    for (let i = 0; i < 19; i++) tally = addSample(tally, frameFeatures(face()), false);
    expect(summarize(tally)).toBeNull();
    tally = addSample(tally, frameFeatures(face()), false);
    expect(summarize(tally)).toMatchObject({ mouthMovementWhileSpeakingPercent: null });
    expect(visionObservations(summarize(tally)!)).toEqual([
      "Your face stayed in the camera frame almost all the time.",
    ]);
  });

  it("notes little lip movement while speaking, neutrally", () => {
    let tally = EMPTY_TALLY;
    for (let i = 0; i < 20; i++) tally = addSample(tally, frameFeatures(face()), true);
    expect(visionObservations(summarize(tally)!)).toContain(
      "While you spoke, little lip movement was visible. Opening your mouth a little more can make French sounds clearer.",
    );
  });
});
