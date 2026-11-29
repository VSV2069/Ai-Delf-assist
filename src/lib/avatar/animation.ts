/**
 * Pure animation maths for the built-in teacher (no DOM, no WebGL), so the
 * lip-sync behaviour is unit-tested independently of the renderer.
 */

/** RMS of a time-domain byte buffer (128 = silence), 0–1. */
export function rmsLevel(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let index = 0; index < samples.length; index++) {
    const centered = ((samples[index] ?? 128) - 128) / 128;
    sum += centered * centered;
  }
  return Math.min(1, Math.sqrt(sum / samples.length));
}

/** Below this level the mouth stays closed (noise gate). */
export const MOUTH_GATE = 0.015;

/** How open the mouth should be (0–1) for a given voice level. */
export function mouthTarget(level: number): number {
  if (!Number.isFinite(level) || level <= MOUTH_GATE) return 0;
  return Math.min(1, (level - MOUTH_GATE) * 7);
}

/**
 * Exponential smoothing with a fast attack and a slower release, so the
 * mouth opens with syllables and closes naturally between them.
 */
export function smoothMouth(previous: number, target: number, dtMs: number): number {
  const tau = target > previous ? 45 : 110;
  const alpha = 1 - Math.exp(-Math.max(0, dtMs) / tau);
  return previous + (target - previous) * alpha;
}

/** Natural interval between blinks: 2.5–6 s. */
export function nextBlinkDelay(random: number = Math.random()): number {
  return 2500 + Math.min(1, Math.max(0, random)) * 3500;
}

export const BLINK_MS = 150;

/** Eyelid closure (0 open → 1 closed) during a blink that started `elapsedMs` ago. */
export function blinkClosure(elapsedMs: number): number {
  if (elapsedMs < 0 || elapsedMs > BLINK_MS) return 0;
  const half = BLINK_MS / 2;
  return elapsedMs <= half ? elapsedMs / half : (BLINK_MS - elapsedMs) / half;
}

/** Gentle idle head motion (radians); disabled when motion should be reduced. */
export function idleHeadPose(
  timeMs: number,
  reducedMotion: boolean,
): { yaw: number; pitch: number; roll: number } {
  if (reducedMotion) return { yaw: 0, pitch: 0, roll: 0 };
  const t = timeMs / 1000;
  return {
    yaw: Math.sin(t * 0.45) * 0.08,
    pitch: Math.sin(t * 0.7 + 1.2) * 0.035,
    roll: Math.sin(t * 0.33 + 0.4) * 0.025,
  };
}
