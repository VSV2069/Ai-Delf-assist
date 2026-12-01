import { z } from "zod";

import type { RealtimeEvent } from "./events";

/**
 * Gemini Live wire protocol (browser-safe: no SDK runtime import). Shapes are
 * the official ones — API reference "Live API - WebSockets API reference" and
 * the `@google/genai@3.6.1` SDK, whose `Live.connect()` builds the same URL and
 * setup message (docs/AI_SYSTEM.md §12). `gemini-protocol.test.ts` checks the
 * parsed shapes against the SDK's `LiveServerMessage` type.
 */
export const GEMINI_LIVE_HOST = "generativelanguage.googleapis.com";
/** Ephemeral tokens work with the Live API on v1beta (docs, read 2026-12-01). */
export const GEMINI_LIVE_API_VERSION = "v1beta";
/** Learner audio we send: raw 16-bit little-endian PCM, mono, 16 kHz. */
export const GEMINI_INPUT_SAMPLE_RATE = 16_000;
/** Model audio we receive: 16-bit PCM at 24 kHz unless the MIME type says otherwise. */
export const GEMINI_OUTPUT_SAMPLE_RATE = 24_000;
/** Steering notes are labelled user text; the locked instructions explain the label. */
export const CLASSROOM_NOTE_PREFIX = "[Classroom note]";
export const START_NOTE =
  "The learner has joined and can hear you. Begin now, exactly as your instructions describe.";

/**
 * WebSocket URL for a session constrained by an ephemeral token (the SDK uses
 * `BidiGenerateContentConstrained` with `access_token=` for `auth_tokens/…`).
 */
export function geminiLiveUrl(token: string, apiVersion: string = GEMINI_LIVE_API_VERSION): string {
  const access = encodeURIComponent(token).replace(/%2F/gi, "/");
  return `wss://${GEMINI_LIVE_HOST}/ws/google.ai.generativelanguage.${apiVersion}.GenerativeService.BidiGenerateContentConstrained?access_token=${access}`;
}

/** Model resource name as the setup message expects it (`models/{model}`). */
export function modelResourceName(model: string): string {
  return model.startsWith("models/") ? model : `models/${model}`;
}

// ── Client messages ────────────────────────────────────────────────────────

export interface GeminiContentTurn {
  role: "user" | "model";
  parts: { text: string }[];
}

export type GeminiClientMessage =
  | { setup: { model: string; sessionResumption: { handle?: string } } }
  | { realtimeInput: { audio: { data: string; mimeType: string } } }
  | { realtimeInput: { audioStreamEnd: true } }
  | { realtimeInput: { activityStart: Record<string, never> } }
  | { realtimeInput: { activityEnd: Record<string, never> } }
  | { clientContent: { turns: GeminiContentTurn[]; turnComplete: boolean } };

/**
 * The browser's setup: the model plus session resumption. Everything else
 * (instructions, voice, transcription, turn-taking) is locked in the token and
 * set by our server; anything else sent here is ignored by the API.
 */
export function setupMessage(model: string, resumptionHandle?: string): GeminiClientMessage {
  return {
    setup: {
      model: modelResourceName(model),
      sessionResumption: resumptionHandle ? { handle: resumptionHandle } : {},
    },
  };
}

export function audioMessage(base64Pcm: string): GeminiClientMessage {
  return {
    realtimeInput: {
      audio: { data: base64Pcm, mimeType: `audio/pcm;rate=${GEMINI_INPUT_SAMPLE_RATE}` },
    },
  };
}

/** Sent when the microphone is muted, to flush cached audio (docs: automatic VAD). */
export function audioStreamEndMessage(): GeminiClientMessage {
  return { realtimeInput: { audioStreamEnd: true } };
}

/**
 * Turn boundaries we decide on the device (automatic VAD is disabled in the
 * locked setup): the learner's turn starts on speech and ends only after a
 * long silence or when they press "I've finished" (docs: "Disable automatic
 * VAD and send activityStart and activityEnd messages manually").
 */
export function activityStartMessage(): GeminiClientMessage {
  return { realtimeInput: { activityStart: {} } };
}

export function activityEndMessage(): GeminiClientMessage {
  return { realtimeInput: { activityEnd: {} } };
}

export function classroomNote(text: string): string {
  return `${CLASSROOM_NOTE_PREFIX} ${text}`;
}

/** History (after a fresh reconnect) and notes, then ask the model to speak. */
export function clientContentMessage(
  turns: GeminiContentTurn[],
  turnComplete = true,
): GeminiClientMessage {
  return { clientContent: { turns, turnComplete } };
}

// ── Server messages ────────────────────────────────────────────────────────

const transcriptionSchema = z.object({
  text: z.string().optional(),
  finished: z.boolean().optional(),
});

const partSchema = z.object({
  inlineData: z.object({ mimeType: z.string().optional(), data: z.string() }).optional(),
  text: z.string().optional(),
  thought: z.boolean().optional(),
});

export const geminiServerMessageSchema = z.object({
  setupComplete: z.object({}).optional(),
  serverContent: z
    .object({
      modelTurn: z.object({ parts: z.array(partSchema).optional() }).optional(),
      turnComplete: z.boolean().optional(),
      interrupted: z.boolean().optional(),
      generationComplete: z.boolean().optional(),
      inputTranscription: transcriptionSchema.optional(),
      outputTranscription: transcriptionSchema.optional(),
    })
    .optional(),
  goAway: z.object({ timeLeft: z.string().optional() }).optional(),
  sessionResumptionUpdate: z
    .object({ newHandle: z.string().optional(), resumable: z.boolean().optional() })
    .optional(),
  voiceActivity: z.object({ voiceActivityType: z.string().optional() }).optional(),
  voiceActivityDetectionSignal: z.object({ vadSignalType: z.string().optional() }).optional(),
});
export type GeminiServerMessage = z.infer<typeof geminiServerMessageSchema>;

/** Parses one WebSocket frame (text or binary JSON). Never throws. */
export function parseGeminiMessage(data: unknown): GeminiServerMessage | null {
  let text: string;
  if (typeof data === "string") text = data;
  else if (ArrayBuffer.isView(data)) text = new TextDecoder().decode(data);
  // Tag check rather than instanceof: frames can come from another realm.
  else if (Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
    text = new TextDecoder().decode(new Uint8Array(data as ArrayBuffer));
  } else return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = geminiServerMessageSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** "1.5s" → 1500 (protobuf Duration JSON). Unknown → null. */
export function durationToMs(duration: string | undefined): number | null {
  if (!duration) return null;
  const match = /^(\d+(?:\.\d+)?)s$/.exec(duration.trim());
  return match ? Math.round(Number(match[1]) * 1000) : null;
}

/** Sample rate from a MIME type like `audio/pcm;rate=24000`. */
export function sampleRateOf(mimeType: string | undefined): number {
  const match = /rate=(\d+)/.exec(mimeType ?? "");
  const rate = match ? Number(match[1]) : NaN;
  return Number.isFinite(rate) && rate >= 8000 && rate <= 96_000 ? rate : GEMINI_OUTPUT_SAMPLE_RATE;
}

// ── Translation to the classroom's realtime events ─────────────────────────

export interface TeacherAudioChunk {
  responseId: string;
  data: string;
  sampleRate: number;
}

export interface TranslatorOutput {
  events: RealtimeEvent[];
  audio: TeacherAudioChunk[];
  /** Stop and drop queued teacher audio now (barge-in). */
  clearPlayback: boolean;
}

interface LearnerTurn {
  id: string;
  seq: number;
  text: string;
  stopped: boolean;
  /** Finalise as failed if no text has arrived by then (client clock, ms). */
  expireAt: number | null;
}

interface TeacherTurn {
  id: string;
  responseId: string;
  seq: number;
  text: string;
  /** Barge-in or manual interrupt: the reply was not fully delivered. */
  cancelled: boolean;
}

/** How long a learner turn waits for a late transcript before it's marked failed. */
export const LATE_TRANSCRIPT_GRACE_MS = 2500;

/**
 * Pure translator from Gemini Live server messages to the OpenAI-shaped
 * events the classroom already understands (transcript reducer, pause
 * monitor, sync). Gemini gives transcripts without confidence scores, so
 * learner turns complete without logprobs: confidence stays unknown and such
 * turns are never used to report mistakes.
 *
 * `now` is milliseconds since the conversation started (client clock).
 */
export class GeminiEventTranslator {
  private seq = 0;
  private learner: LearnerTurn | null = null;
  private teacher: TeacherTurn | null = null;
  private turnsSeen = 0;
  /** The next model turn answers our note (no learner speech before it). */
  private answeringNote = false;
  private readonly prefix: string;

  constructor(prefix = "gemini") {
    this.prefix = prefix;
  }

  get activeResponseId(): string | null {
    return this.teacher?.responseId ?? null;
  }

  /** We sent text that asks the model to reply (greeting, steering note). */
  expectNoteResponse(): void {
    this.answeringNote = true;
  }

  translate(message: GeminiServerMessage, now: number): TranslatorOutput {
    const out: TranslatorOutput = { events: [], audio: [], clearPlayback: false };
    this.expireLearner(now, out);
    if (message.setupComplete) out.events.push({ type: "session.created" });

    const activity =
      message.voiceActivity?.voiceActivityType ??
      (message.voiceActivityDetectionSignal?.vadSignalType === "VAD_SIGNAL_TYPE_SOS"
        ? "ACTIVITY_START"
        : message.voiceActivityDetectionSignal?.vadSignalType === "VAD_SIGNAL_TYPE_EOS"
          ? "ACTIVITY_END"
          : undefined);
    if (activity === "ACTIVITY_START") this.learnerStarted(now, out);

    const content = message.serverContent;
    const heard = content?.inputTranscription?.text;
    if (heard) this.learnerText(heard, now, out);
    if (content?.inputTranscription?.finished) this.finishLearner(out, now, true);
    if (activity === "ACTIVITY_END") this.learnerStopped(now, out);

    for (const part of content?.modelTurn?.parts ?? []) {
      const inline = part.inlineData;
      if (!inline || part.thought || !(inline.mimeType ?? "audio/pcm").startsWith("audio/pcm")) {
        continue;
      }
      const teacher = this.ensureTeacher(now, out);
      if (!teacher.cancelled) {
        out.audio.push({
          responseId: teacher.responseId,
          data: inline.data,
          sampleRate: sampleRateOf(inline.mimeType),
        });
      }
    }

    const said = content?.outputTranscription?.text;
    if (said) {
      const teacher = this.ensureTeacher(now, out);
      teacher.text += said;
      out.events.push({
        type: "response.output_audio_transcript.delta",
        response_id: teacher.responseId,
        item_id: teacher.id,
        delta: said,
      });
    }

    if (content?.interrupted && this.teacher && !this.teacher.cancelled) {
      this.teacher.cancelled = true;
      out.clearPlayback = true;
      out.events.push({
        type: "output_audio_buffer.cleared",
        response_id: this.teacher.responseId,
      });
    }
    if (content?.turnComplete) this.completeTeacher(now, out);
    return out;
  }

  /** Manual interrupt: drop the rest of this reply's audio. */
  cancelActive(): TranslatorOutput {
    const out: TranslatorOutput = { events: [], audio: [], clearPlayback: true };
    if (this.teacher && !this.teacher.cancelled) {
      this.teacher.cancelled = true;
      out.events.push({
        type: "output_audio_buffer.cleared",
        response_id: this.teacher.responseId,
      });
    }
    return out;
  }

  /** Late transcripts that never arrived (called on a timer). */
  tick(now: number): TranslatorOutput {
    const out: TranslatorOutput = { events: [], audio: [], clearPlayback: false };
    this.expireLearner(now, out);
    return out;
  }

  /** The connection is gone (resumption or close): settle every open turn. */
  reset(now: number): TranslatorOutput {
    const out: TranslatorOutput = { events: [], audio: [], clearPlayback: true };
    if (this.teacher) {
      if (!this.teacher.cancelled) {
        this.teacher.cancelled = true;
        out.events.push({
          type: "output_audio_buffer.cleared",
          response_id: this.teacher.responseId,
        });
      }
      this.completeTeacher(now, out);
    }
    this.finishLearner(out, now, true);
    this.answeringNote = false;
    return out;
  }

  private nextId(kind: "learner" | "teacher" | "response"): string {
    this.seq += 1;
    return `${this.prefix}_${kind}_${this.seq}`;
  }

  private learnerStarted(now: number, out: TranslatorOutput): void {
    if (this.learner && !this.learner.stopped && this.learner.text === "") return;
    if (this.learner) this.finishLearner(out, now, true);
    this.openLearner(now, out);
  }

  private openLearner(now: number, out: TranslatorOutput): LearnerTurn {
    const learner: LearnerTurn = {
      id: this.nextId("learner"),
      seq: this.seq,
      text: "",
      stopped: false,
      expireAt: null,
    };
    this.learner = learner;
    this.answeringNote = false;
    out.events.push({
      type: "input_audio_buffer.speech_started",
      item_id: learner.id,
      audio_start_ms: Math.max(0, Math.round(now)),
    });
    return learner;
  }

  private learnerText(text: string, now: number, out: TranslatorOutput): void {
    const learner = this.learner ?? this.openLearner(now, out);
    learner.text += text;
    out.events.push({
      type: "conversation.item.input_audio_transcription.delta",
      item_id: learner.id,
      delta: text,
    });
    // A transcript that arrives late for a turn already answered completes it.
    if (learner.expireAt !== null) this.finishLearner(out, now, true);
  }

  private learnerStopped(now: number, out: TranslatorOutput): void {
    const learner = this.learner;
    if (!learner || learner.stopped) return;
    learner.stopped = true;
    out.events.push({
      type: "input_audio_buffer.speech_stopped",
      item_id: learner.id,
      audio_end_ms: Math.max(0, Math.round(now)),
    });
  }

  /**
   * Completes the open learner turn. Without text yet, it waits for a late
   * transcript (`force` = no more waiting: an empty turn is marked failed).
   */
  private finishLearner(out: TranslatorOutput, now: number, force = false): void {
    const learner = this.learner;
    if (!learner) return;
    this.learnerStopped(now, out);
    const transcript = learner.text.trim();
    if (!transcript && !force) {
      learner.expireAt ??= now + LATE_TRANSCRIPT_GRACE_MS;
      return;
    }
    this.learner = null;
    out.events.push(
      transcript
        ? {
            type: "conversation.item.input_audio_transcription.completed",
            item_id: learner.id,
            transcript,
          }
        : {
            type: "conversation.item.input_audio_transcription.failed",
            item_id: learner.id,
            error: { code: "no_transcript" },
          },
    );
  }

  private expireLearner(now: number, out: TranslatorOutput): void {
    const learner = this.learner;
    if (learner?.expireAt != null && now >= learner.expireAt) this.finishLearner(out, now, true);
  }

  private ensureTeacher(now: number, out: TranslatorOutput): TeacherTurn {
    if (this.teacher) return this.teacher;
    if (this.learner) {
      this.learnerStopped(now, out);
    } else if (!this.answeringNote && this.turnsSeen > 0) {
      // The model is answering speech whose transcript hasn't arrived yet:
      // keep the learner's turn before the reply in the transcript.
      this.openLearner(now, out);
      this.learnerStopped(now, out);
    }
    this.answeringNote = false;
    const teacher: TeacherTurn = {
      id: this.nextId("teacher"),
      responseId: this.nextId("response"),
      seq: this.seq,
      text: "",
      cancelled: false,
    };
    this.teacher = teacher;
    this.turnsSeen += 1;
    out.events.push({
      type: "response.created",
      response: { id: teacher.responseId, status: "in_progress" },
    });
    return teacher;
  }

  private completeTeacher(now: number, out: TranslatorOutput): void {
    const teacher = this.teacher;
    if (!teacher) return;
    this.teacher = null;
    if (teacher.text) {
      out.events.push({
        type: "response.output_audio_transcript.done",
        response_id: teacher.responseId,
        item_id: teacher.id,
        transcript: teacher.text,
      });
    }
    out.events.push({
      type: "response.done",
      response: { id: teacher.responseId, status: teacher.cancelled ? "cancelled" : "completed" },
    });
    // The learner turn this reply answered is complete (or waits briefly for
    // a late transcript). A turn started after the reply began (barge-in) stays open.
    if (this.learner && this.learner.seq < teacher.seq) this.finishLearner(out, now);
  }
}
