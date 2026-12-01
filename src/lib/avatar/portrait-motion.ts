import { mouthTarget, nextBlinkDelay } from "./animation";
import { RESTING_POSE, type PortraitPose } from "./portrait-rig";

/**
 * Turns the teacher's voice (loudness + a coarse spectrum) and the classroom
 * state into the portrait's expression, frame by frame (pure: the clock and
 * the randomness are passed in). Only the voice's loudness and spectrum are
 * read; nothing is recorded or stored.
 */
export interface VoiceFrame {
  /** RMS level of the teacher's voice, 0–1. */
  level: number;
  /** Energy below ~1 kHz vs 1.5–3.5 kHz: high = rounded vowels (o, ou). */
  lowShare: number;
}

export interface MotionInput {
  dtMs: number;
  nowMs: number;
  voice: VoiceFrame;
  /** The learner is speaking: the teacher listens (slight tilt, small nods). */
  listening: boolean;
  reducedMotion: boolean;
  random: () => number;
}

const approach = (current: number, target: number, dtMs: number, tauMs: number) =>
  current + (target - current) * (1 - Math.exp(-Math.max(0, dtMs) / tauMs));

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Spectrum → lowShare. Bins of a byte frequency spectrum, with the sample rate. */
export function lowShare(spectrum: ArrayLike<number>, sampleRate: number): number {
  const binHz = sampleRate / 2 / Math.max(1, spectrum.length);
  let low = 0;
  let high = 0;
  for (let index = 0; index < spectrum.length; index++) {
    const hz = index * binHz;
    const value = (spectrum[index] ?? 0) / 255;
    if (hz >= 250 && hz < 1000) low += value * value;
    else if (hz >= 1500 && hz < 3500) high += value * value;
  }
  return low + high > 1e-6 ? low / (low + high) : 0.5;
}

/** Rounded-vowel amount from lowShare (speech typically sits between 0.55 and 0.9). */
export function roundness(share: number): number {
  return clamp01((share - 0.68) / 0.2);
}

export class PortraitMotion {
  pose: PortraitPose = { ...RESTING_POSE };
  private nextBlinkAt: number | null = null;
  private blinkStart = -1;
  private doubleBlink = false;
  private slowLevel = 0;
  private envelope = 0;
  private browTarget = 0;
  private lastEmphasis = -Infinity;
  private nextNodAt = 0;
  private nodStart = -Infinity;

  step(input: MotionInput): PortraitPose {
    const { dtMs, nowMs, voice, listening, reducedMotion, random } = input;
    const pose = { ...this.pose };

    // Jaw: fast opening with each syllable, slower closing between them.
    const target = mouthTarget(voice.level);
    pose.open = approach(pose.open, target, dtMs, target > pose.open ? 40 : 95);
    pose.round = approach(pose.round, target > 0.05 ? roundness(voice.lowShare) : 0, dtMs, 90);

    // Brows lift a little on stressed syllables (a peak well above the recent average).
    this.slowLevel = approach(this.slowLevel, voice.level, dtMs, 900);
    if (
      target > 0.15 &&
      voice.level > this.slowLevel * 1.7 + 0.02 &&
      nowMs - this.lastEmphasis > 700
    ) {
      this.lastEmphasis = nowMs;
      this.browTarget = 0.6 + random() * 0.4;
    }
    this.browTarget = approach(this.browTarget, 0, dtMs, 260);
    pose.brow = approach(pose.brow, this.browTarget, dtMs, 80);

    // A warm, slight smile; a little more while listening.
    pose.smile = approach(pose.smile, listening ? 0.32 : target > 0.05 ? 0.1 : 0.2, dtMs, 600);

    // Blinks every 2.5–6 s, sometimes double. Blinks stay with reduced motion
    // (they aren't a motion effect); head movement doesn't.
    this.nextBlinkAt ??= nowMs + nextBlinkDelay(random());
    if (this.blinkStart < 0 && nowMs >= this.nextBlinkAt) {
      this.blinkStart = nowMs;
      this.doubleBlink = random() < 0.12;
    }
    pose.blink = 0;
    if (this.blinkStart >= 0) {
      const elapsed = nowMs - this.blinkStart;
      pose.blink = blinkCurve(elapsed);
      if (elapsed > BLINK_TOTAL_MS) {
        if (this.doubleBlink) {
          this.doubleBlink = false;
          this.blinkStart = nowMs + 90;
        } else {
          this.blinkStart = -1;
          this.nextBlinkAt = nowMs + nextBlinkDelay(random());
        }
      }
    }

    // Head: idle sway, nods that follow the speech, attentive tilt while listening.
    this.envelope = approach(this.envelope, voice.level, dtMs, 220);
    if (reducedMotion) {
      pose.roll = 0;
      pose.nod = 0;
      pose.sway = 0;
    } else {
      const t = nowMs / 1000;
      if (listening && nowMs >= this.nextNodAt) {
        this.nodStart = nowMs;
        this.nextNodAt = nowMs + 2200 + random() * 2500;
      }
      const nodPulse = Math.max(0, Math.sin(Math.min(1, (nowMs - this.nodStart) / 700) * Math.PI));
      pose.roll = approach(
        pose.roll,
        Math.sin(t * 0.37 + 0.4) * 0.012 + (listening ? 0.03 : 0),
        dtMs,
        500,
      );
      pose.nod = Math.sin(t * 0.61 + 1.1) * 0.0025 + this.envelope * 0.02 + nodPulse * 0.005;
      pose.sway = Math.sin(t * 0.29) * 0.0025;
    }

    this.pose = pose;
    return pose;
  }
}

const BLINK_CLOSE_MS = 70;
const BLINK_OPEN_MS = 110;
export const BLINK_TOTAL_MS = BLINK_CLOSE_MS + BLINK_OPEN_MS;

/** Eyelid closure during a blink: quick to close, slower to open. */
export function blinkCurve(elapsedMs: number): number {
  if (elapsedMs < 0 || elapsedMs > BLINK_TOTAL_MS) return 0;
  if (elapsedMs <= BLINK_CLOSE_MS) return easeInOut(elapsedMs / BLINK_CLOSE_MS);
  return 1 - easeInOut((elapsedMs - BLINK_CLOSE_MS) / BLINK_OPEN_MS);
}

function easeInOut(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}
