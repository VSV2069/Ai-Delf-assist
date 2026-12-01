/**
 * Local voice-activity detector (pure): tells the classroom the learner is
 * speaking as soon as their microphone carries speech, instead of waiting for
 * the provider's transcript (Gemini sends it late). Used only for the pause
 * monitor, so a long answer is never mistaken for silence and interrupted by
 * a nudge. Only the loudness of each block is used; nothing is stored.
 */
export interface VoiceActivityOptions {
  /** RMS above which a block counts as speech. */
  startThreshold?: number;
  /** RMS below which a block counts as quiet (hysteresis). */
  stopThreshold?: number;
  /** Speech must last this long before "started" (ignores clicks and coughs). */
  minSpeechMs?: number;
  /** Quiet must last this long before "stopped" (natural pauses stay inside the answer). */
  hangoverMs?: number;
}

export function rms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let index = 0; index < samples.length; index++) sum += samples[index]! * samples[index]!;
  return Math.sqrt(sum / samples.length);
}

export class VoiceActivityDetector {
  private readonly startThreshold: number;
  private readonly stopThreshold: number;
  private readonly minSpeechMs: number;
  private readonly hangoverMs: number;
  private speaking = false;
  private loudMs = 0;
  private quietMs = 0;

  constructor(options: VoiceActivityOptions = {}) {
    this.startThreshold = options.startThreshold ?? 0.02;
    this.stopThreshold = options.stopThreshold ?? 0.012;
    this.minSpeechMs = options.minSpeechMs ?? 200;
    this.hangoverMs = options.hangoverMs ?? 1500;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }

  /**
   * Feeds one block (`durationMs` long). Returns "started"/"stopped" when the
   * state changes, otherwise null.
   */
  push(samples: Float32Array, durationMs: number): "started" | "stopped" | null {
    const level = rms(samples);
    if (!this.speaking) {
      this.loudMs = level >= this.startThreshold ? this.loudMs + durationMs : 0;
      if (this.loudMs >= this.minSpeechMs) {
        this.speaking = true;
        this.quietMs = 0;
        return "started";
      }
      return null;
    }
    this.quietMs = level < this.stopThreshold ? this.quietMs + durationMs : 0;
    if (this.quietMs >= this.hangoverMs) {
      this.speaking = false;
      this.loudMs = 0;
      return "stopped";
    }
    return null;
  }

  reset(): void {
    this.speaking = false;
    this.loudMs = 0;
    this.quietMs = 0;
  }
}
