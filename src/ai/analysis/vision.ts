import { VISION_VERSION, type VisionSummary } from "@/domain/vision";

export { VISION_VERSION, visionSummarySchema, type VisionSummary } from "@/domain/vision";

/**
 * On-device camera observations (pure). Works on face-landmark geometry only
 * — presence, position in the frame, approximate head turn and gaze, lip
 * opening — never on expressions: no emotion, personality, attention or
 * honesty is inferred, and nothing here is used for any score. Frames never
 * leave the device; only these aggregate shares can be stored, with consent.
 */
/** Samples per second taken from the self-view. */
export const VISION_SAMPLE_FPS = 2;

/** Normalised image coordinates (0–1), as returned by the face landmarker. */
export interface Point {
  x: number;
  y: number;
}

/** Face-mesh landmark indices (MediaPipe canonical face model, 478 points with irises). */
const L = {
  noseTip: 1,
  upperLip: 13,
  lowerLip: 14,
  rightEyeOuter: 33,
  rightEyeInner: 133,
  leftEyeInner: 362,
  leftEyeOuter: 263,
  rightIris: 468,
  leftIris: 473,
} as const;

export interface FrameFeatures {
  face: boolean;
  /** The face box touches the edge of the frame. */
  partlyOut: boolean;
  /** Head turned noticeably to one side (approximate, from the nose position). */
  headTurned: boolean;
  /** Eyes turned away from the screen (approximate, from the irises). */
  eyesAway: boolean;
  /** Lip gap relative to face height (0 when closed). */
  mouthOpening: number;
}

export const NO_FACE: FrameFeatures = {
  face: false,
  partlyOut: false,
  headTurned: false,
  eyesAway: false,
  mouthOpening: 0,
};

const EDGE = 0.02;
const HEAD_TURN = 0.45;
const GAZE_MIN = 0.3;
const GAZE_MAX = 0.7;

function ratio(value: number, from: number, to: number): number | null {
  const span = to - from;
  return Math.abs(span) < 1e-6 ? null : (value - from) / span;
}

/** Features of one frame from the first face's landmarks (or none). */
export function frameFeatures(landmarks: readonly Point[] | undefined): FrameFeatures {
  if (!landmarks || landmarks.length < 468) return NO_FACE;
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (const point of landmarks) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }
  const width = maxX - minX;
  const height = maxY - minY;
  if (width <= 0 || height <= 0) return NO_FACE;

  const nose = landmarks[L.noseTip]!;
  const turn = (nose.x - (minX + maxX) / 2) / (width / 2);

  let eyesAway = false;
  if (landmarks.length >= 478) {
    const right = ratio(
      landmarks[L.rightIris]!.x,
      landmarks[L.rightEyeOuter]!.x,
      landmarks[L.rightEyeInner]!.x,
    );
    const left = ratio(
      landmarks[L.leftIris]!.x,
      landmarks[L.leftEyeInner]!.x,
      landmarks[L.leftEyeOuter]!.x,
    );
    const values = [right, left].filter((value): value is number => value !== null);
    if (values.length > 0) {
      const gaze = values.reduce((a, b) => a + b, 0) / values.length;
      eyesAway = gaze < GAZE_MIN || gaze > GAZE_MAX;
    }
  }

  return {
    face: true,
    partlyOut: minX < EDGE || minY < EDGE || maxX > 1 - EDGE || maxY > 1 - EDGE,
    headTurned: Math.abs(turn) > HEAD_TURN,
    eyesAway,
    mouthOpening: Math.max(0, landmarks[L.lowerLip]!.y - landmarks[L.upperLip]!.y) / height,
  };
}

// ── Aggregation ──────────────────────────────────────────────────────────────
export interface VisionTally {
  samples: number;
  face: number;
  partlyOut: number;
  awayFromScreen: number;
  /** Samples taken while the learner was speaking (with a face visible). */
  speaking: number;
  /** …of which the lips visibly moved since the previous sample. */
  speakingMouthMoving: number;
  lastMouthOpening: number | null;
}

export const EMPTY_TALLY: VisionTally = {
  samples: 0,
  face: 0,
  partlyOut: 0,
  awayFromScreen: 0,
  speaking: 0,
  speakingMouthMoving: 0,
  lastMouthOpening: null,
};

/** Lip-gap change between two samples that counts as movement. */
const MOUTH_MOVEMENT = 0.015;

export function addSample(
  tally: VisionTally,
  features: FrameFeatures,
  learnerSpeaking: boolean,
): VisionTally {
  const moved =
    features.face &&
    tally.lastMouthOpening !== null &&
    Math.abs(features.mouthOpening - tally.lastMouthOpening) > MOUTH_MOVEMENT;
  const speaking = learnerSpeaking && features.face;
  return {
    samples: tally.samples + 1,
    face: tally.face + (features.face ? 1 : 0),
    partlyOut: tally.partlyOut + (features.face && features.partlyOut ? 1 : 0),
    awayFromScreen:
      tally.awayFromScreen + (features.face && (features.headTurned || features.eyesAway) ? 1 : 0),
    speaking: tally.speaking + (speaking ? 1 : 0),
    speakingMouthMoving: tally.speakingMouthMoving + (speaking && moved ? 1 : 0),
    lastMouthOpening: features.face ? features.mouthOpening : null,
  };
}

/** Below this, a summary says too little to be shown or stored. */
export const MIN_SAMPLES = 20;
const MIN_SPEAKING_SAMPLES = 10;

const percent = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function summarize(tally: VisionTally): VisionSummary | null {
  if (tally.samples < MIN_SAMPLES) return null;
  return {
    version: VISION_VERSION,
    measuredSeconds: Math.round(tally.samples / VISION_SAMPLE_FPS),
    inFramePercent: percent(tally.face, tally.samples),
    partlyOutPercent: percent(tally.partlyOut, tally.face),
    awayFromScreenPercent: percent(tally.awayFromScreen, tally.face),
    mouthMovementWhileSpeakingPercent:
      tally.speaking >= MIN_SPEAKING_SAMPLES
        ? percent(tally.speakingMouthMoving, tally.speaking)
        : null,
  };
}

/**
 * Plain, neutral sentences about framing and posture — what a camera can
 * actually show. Never about feelings, attention, effort or personality.
 */
export function visionObservations(summary: VisionSummary): string[] {
  const notes: string[] = [];
  const outOfFrame = 100 - summary.inFramePercent;
  if (outOfFrame >= 15) {
    notes.push(
      `Your face was outside the camera frame for about ${outOfFrame} % of the measured time.`,
    );
  } else {
    notes.push("Your face stayed in the camera frame almost all the time.");
  }
  if (summary.partlyOutPercent >= 15) {
    notes.push(
      `Your face was partly outside the frame for about ${summary.partlyOutPercent} % of the time it was visible — moving back a little can help.`,
    );
  }
  if (summary.awayFromScreenPercent >= 30) {
    notes.push(
      `You were turned away from the screen for about ${summary.awayFromScreenPercent} % of the time (approximate).`,
    );
  }
  if (
    summary.mouthMovementWhileSpeakingPercent !== null &&
    summary.mouthMovementWhileSpeakingPercent < 30
  ) {
    notes.push(
      "While you spoke, little lip movement was visible. Opening your mouth a little more can make French sounds clearer.",
    );
  }
  return notes;
}
