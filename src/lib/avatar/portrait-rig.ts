import { z } from "zod";

/**
 * Rig of the photorealistic portrait teacher (pure: no DOM, no WebGL). The
 * landmarks come from `npm run avatar:landmarks` (MediaPipe, offline, once):
 * normalised image coordinates, x right, y down. The renderer turns them into
 * shader uniforms; everything that decides *how much* the face moves lives
 * here and in `portraitPose()`, so it is unit-tested without a GPU.
 */
const point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
const eye = z.object({ outer: point, inner: point, upper: point, lower: point });

export const portraitRigSchema = z.object({
  version: z.literal(1),
  name: z.string(),
  image: z.string().startsWith("/avatar/"),
  size: z.int().positive(),
  mouth: z.object({
    left: point,
    right: point,
    innerLeft: point,
    innerRight: point,
    upperInner: point,
    lowerInner: point,
    upperOuter: point,
    lowerOuter: point,
  }),
  noseBase: point,
  chin: point,
  jaw: z.object({ left: point, right: point }),
  cheeks: z.object({ left: point, right: point }),
  eyes: z.object({ left: eye, right: eye }),
  brows: z.object({ left: point, right: point }),
  forehead: point,
});
export type PortraitRig = z.infer<typeof portraitRigSchema>;
export type Point = readonly [number, number];

/** Geometry the shader needs, derived once per rig. */
export interface RigGeometry {
  /** Mouth centre (between the lips) and half width (corner to corner / 2). */
  mouthCenter: Point;
  mouthHalfWidth: number;
  /** Lip line y = mouthCenter.y + lipCurve · (x − cx)² (corners vs centre). */
  lipCurve: number;
  /** Largest jaw drop (image units): part of the lip-to-chin distance. */
  maxJawDrop: number;
  chinY: number;
  noseBaseY: number;
  /** Jaw half width at the mouth (beyond it the cheeks don't follow). */
  jawHalfWidth: number;
  /** Neck pivot of the head motion, and where the head region ends. */
  neckPivot: Point;
  /** Per eye: centre x, half width, upper and lower lid y. */
  eyes: { cx: number; halfWidth: number; upper: number; lower: number }[];
  /** Brow centres and the face height (for proportional movements). */
  brows: Point[];
  faceHeight: number;
}

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function rigGeometry(rig: PortraitRig): RigGeometry {
  const { mouth } = rig;
  const center = mid(mouth.upperInner, mouth.lowerInner);
  const halfWidth = Math.abs(mouth.right[0] - mouth.left[0]) / 2;
  const cornerY = (mouth.left[1] + mouth.right[1]) / 2;
  const lipCurve = halfWidth > 0 ? (cornerY - center[1]) / (halfWidth * halfWidth) : 0;
  const faceHeight = Math.max(0.05, rig.chin[1] - rig.forehead[1]);
  return {
    mouthCenter: center,
    mouthHalfWidth: halfWidth,
    lipCurve,
    maxJawDrop: Math.max(0.004, (rig.chin[1] - center[1]) * 0.32),
    chinY: rig.chin[1],
    noseBaseY: rig.noseBase[1],
    jawHalfWidth: Math.max(halfWidth * 1.3, Math.abs(rig.jaw.right[0] - rig.jaw.left[0]) / 2),
    neckPivot: [rig.chin[0], rig.chin[1] + faceHeight * 0.18],
    eyes: [rig.eyes.left, rig.eyes.right].map((e) => ({
      cx: (e.outer[0] + e.inner[0]) / 2,
      halfWidth: Math.abs(e.inner[0] - e.outer[0]) / 2,
      upper: e.upper[1],
      lower: e.lower[1],
    })),
    brows: [rig.brows.left, rig.brows.right],
    faceHeight,
  };
}

/** Lip line at x (the closed mouth's seam). */
export function lipLineY(geometry: RigGeometry, x: number): number {
  const dx = x - geometry.mouthCenter[0];
  return geometry.mouthCenter[1] + geometry.lipCurve * dx * dx;
}

/**
 * Opening profile across the mouth: 1 at the centre, 0 at the corners
 * (lips stay joined at the corners, like a real mouth).
 */
export function openingProfile(geometry: RigGeometry, x: number, roundness = 0): number {
  const half = geometry.mouthHalfWidth * (1 - 0.22 * roundness);
  const t = Math.abs(x - geometry.mouthCenter[0]) / Math.max(1e-6, half);
  return t >= 1 ? 0 : Math.pow(1 - t * t, 0.55);
}

// ── Expression state driven by the voice ────────────────────────────────────

export interface PortraitPose {
  /** Jaw opening 0–1. */
  open: number;
  /** 0 = wide vowels (é, i), 1 = rounded (o, ou). */
  round: number;
  /** Eyelid closure 0–1. */
  blink: number;
  /** Brow raise 0–1 (emphasis). */
  brow: number;
  /** Gentle smile 0–1. */
  smile: number;
  /** Head roll / nod / sway (radians, image-height units). */
  roll: number;
  nod: number;
  sway: number;
}

export const RESTING_POSE: PortraitPose = {
  open: 0,
  round: 0,
  blink: 0,
  brow: 0,
  smile: 0.18,
  roll: 0,
  nod: 0,
  sway: 0,
};
