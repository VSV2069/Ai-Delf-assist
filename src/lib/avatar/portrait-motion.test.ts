import { describe, expect, it } from "vitest";

import { blinkCurve, BLINK_TOTAL_MS, lowShare, PortraitMotion, roundness } from "./portrait-motion";
import {
  lipLineY,
  openingProfile,
  portraitRigSchema,
  rigGeometry,
  type PortraitRig,
} from "./portrait-rig";

/** A synthetic rig (plausible proportions of a centred face; not from any real person). */
const rig: PortraitRig = portraitRigSchema.parse({
  version: 1,
  name: "test",
  image: "/avatar/test.webp",
  size: 1024,
  mouth: {
    left: [0.45, 0.62],
    right: [0.55, 0.62],
    innerLeft: [0.455, 0.615],
    innerRight: [0.545, 0.615],
    upperInner: [0.5, 0.61],
    lowerInner: [0.5, 0.614],
    upperOuter: [0.5, 0.595],
    lowerOuter: [0.5, 0.635],
  },
  noseBase: [0.5, 0.56],
  chin: [0.5, 0.7],
  jaw: { left: [0.4, 0.64], right: [0.6, 0.64] },
  cheeks: { left: [0.37, 0.5], right: [0.63, 0.5] },
  eyes: {
    left: { outer: [0.41, 0.45], inner: [0.47, 0.45], upper: [0.44, 0.44], lower: [0.44, 0.458] },
    right: { outer: [0.59, 0.45], inner: [0.53, 0.45], upper: [0.56, 0.44], lower: [0.56, 0.458] },
  },
  brows: { left: [0.44, 0.41], right: [0.56, 0.41] },
  forehead: [0.5, 0.33],
});

describe("rig geometry", () => {
  const g = rigGeometry(rig);

  it("places the lip seam between the lips and curves it to the corners", () => {
    expect(g.mouthCenter[1]).toBeCloseTo(0.612, 3);
    expect(lipLineY(g, 0.5)).toBeCloseTo(0.612, 3);
    expect(lipLineY(g, 0.45)).toBeCloseTo(0.62, 3);
    expect(g.mouthHalfWidth).toBeCloseTo(0.05, 3);
  });

  it("opens most at the centre and keeps the corners joined; rounding narrows it", () => {
    expect(openingProfile(g, 0.5)).toBe(1);
    expect(openingProfile(g, 0.55)).toBe(0);
    expect(openingProfile(g, 0.52, 1)).toBeLessThan(openingProfile(g, 0.52, 0));
  });

  it("drops the jaw by a fraction of the lip-to-chin distance", () => {
    expect(g.maxJawDrop).toBeCloseTo((0.7 - 0.612) * 0.32, 4);
    expect(g.neckPivot[1]).toBeGreaterThan(g.chinY);
  });
});

describe("voice features", () => {
  it("finds rounded vowels from a low-heavy spectrum", () => {
    const spectrum = new Uint8Array(512);
    const sampleRate = 48_000;
    const bin = (hz: number) => Math.round(hz / (sampleRate / 2 / 512));
    spectrum.fill(200, bin(300), bin(900));
    expect(lowShare(spectrum, sampleRate)).toBeGreaterThan(0.95);
    expect(roundness(lowShare(spectrum, sampleRate))).toBe(1);
    spectrum.fill(220, bin(1600), bin(3400));
    expect(roundness(lowShare(spectrum, sampleRate))).toBe(0);
  });
});

describe("PortraitMotion", () => {
  const run = (
    levels: number[],
    options: { listening?: boolean; reducedMotion?: boolean; random?: () => number } = {},
  ) => {
    const motion = new PortraitMotion();
    let now = 0;
    const poses = levels.map((level) => {
      now += 16;
      return motion.step({
        dtMs: 16,
        nowMs: now,
        voice: { level, lowShare: 0.6 },
        listening: options.listening ?? false,
        reducedMotion: options.reducedMotion ?? false,
        random: options.random ?? (() => 0.5),
      });
    });
    return poses;
  };

  it("opens the jaw with the voice and closes it in silence", () => {
    const poses = run([...Array(20).fill(0.2), ...Array(30).fill(0)]);
    const peak = Math.max(...poses.map((pose) => pose.open));
    expect(peak).toBeGreaterThan(0.6);
    expect(poses.at(-1)!.open).toBeLessThan(0.05);
  });

  it("lifts the brows on a stressed syllable", () => {
    const poses = run([...Array(80).fill(0.06), ...Array(6).fill(0.35), ...Array(4).fill(0.06)]);
    expect(Math.max(...poses.map((pose) => pose.brow))).toBeGreaterThan(0.2);
  });

  it("blinks quickly and reopens", () => {
    expect(blinkCurve(0)).toBe(0);
    expect(blinkCurve(70)).toBe(1);
    expect(blinkCurve(BLINK_TOTAL_MS)).toBe(0);
    const poses = run(Array(500).fill(0), { random: () => 0.9 });
    expect(Math.max(...poses.map((pose) => pose.blink))).toBeGreaterThan(0.9);
  });

  it("keeps the head still with reduced motion (mouth and blinks still work)", () => {
    const poses = run([...Array(20).fill(0.2)], { reducedMotion: true });
    expect(poses.every((pose) => pose.roll === 0 && pose.nod === 0 && pose.sway === 0)).toBe(true);
    expect(poses.at(-1)!.open).toBeGreaterThan(0.5);
  });

  it("tilts the head and smiles a little more while listening", () => {
    const poses = run(Array(200).fill(0), { listening: true });
    expect(poses.at(-1)!.roll).toBeGreaterThan(0.015);
    expect(poses.at(-1)!.smile).toBeGreaterThan(0.25);
  });
});
