import {
  duePauseAction,
  initialPauseState,
  markPauseActionSent,
  pauseReducer,
  type PauseAction,
  type PauseSignal,
  type PauseState,
} from "@/ai/analysis/pause-monitor";

import {
  createResponse,
  updateSpeechSpeed,
  interruptTeacher,
  RECONNECTED_NOTE,
  restoreHistory,
  outOfBandTextResponse,
  steeringNote,
  type RealtimeClientEvent,
} from "./client-events";
import { RealtimeConnectionError, type ConnectionErrorCode } from "./connection";
import {
  CredentialsError,
  fetchRealtimeCredentials,
  type BrowserRealtimeCredentials,
} from "./credentials";
import type { RealtimeEvent } from "./events";
import {
  MicrophoneError,
  requestMicrophone,
  stopMediaStream,
  toMicrophoneError,
  type MicrophoneErrorCode,
} from "./microphone";
import { initialTranscriptState, transcriptReducer, type TranscriptState } from "./transcript";
import { ProviderConnection, type RealtimeTransport, type TransportOptions } from "./transport";

export type ClassroomPhase =
  "idle" | "requesting_microphone" | "connecting" | "live" | "reconnecting" | "ended" | "failed";

export type ClassroomFailure =
  | { kind: "microphone"; code: MicrophoneErrorCode }
  /** Our API refused (code from the error envelope, user-safe message). */
  | { kind: "credentials"; code: string; message: string; missing?: string[] }
  | { kind: "connection"; code: ConnectionErrorCode };

export interface ClassroomSnapshot {
  phase: ClassroomPhase;
  transcript: TranscriptState;
  failure: ClassroomFailure | null;
  muted: boolean;
  /** Timing hints from the server-built plan (pause nudges, speed). */
  plan: BrowserRealtimeCredentials["plan"] | null;
  reconnectAttempts: number;
  /** Provider `error` events received (non-fatal; details are not shown). */
  providerErrors: number;
  /** Silence tracking and pause metrics (client clock). */
  pause: PauseState;
  /** Current teacher speed (plan value until "Slow down" is used). */
  speechSpeed: number | null;
  /** The teacher's voice stream while connected (avatars read it; never recorded). */
  remoteStream: MediaStream | null;
  /** Out-of-band text requests by purpose (e.g. pronunciation impressions). */
  outOfBand: Readonly<Record<string, OutOfBandState>>;
  /** Voice provider chosen by the server (null until credentials arrive). */
  provider: BrowserRealtimeCredentials["provider"] | null;
  /**
   * The learner's turn is open and the device decides when it ends (Gemini):
   * offer "I've finished" so the teacher answers without waiting for silence.
   */
  learnerTurnOpen: boolean;
}

export type OutOfBandState =
  { status: "pending" } | { status: "done"; text: string } | { status: "failed" };

/** An out-of-band answer that never arrives is reported as failed. */
export const OUT_OF_BAND_TIMEOUT_MS = 30_000;

/** Credential failures a retry cannot fix. */
const PERMANENT_CREDENTIAL_CODES = new Set([
  "NOT_CONFIGURED",
  "RATE_LIMITED",
  "INVALID_STATE",
  "UNAUTHENTICATED",
  "ONBOARDING_REQUIRED",
  "NOT_FOUND",
  "FORBIDDEN",
]);

export interface SessionControllerOptions {
  sessionId: string;
  /**
   * Plays the teacher's voice. Defaults to a detached `Audio` element created
   * on first connect (playback is allowed because the learner clicked "Join").
   */
  audioElement?: HTMLAudioElement | (() => HTMLAudioElement);
  requestMicrophone?: () => Promise<MediaStream>;
  fetchCredentials?: (
    sessionId: string,
    signal: AbortSignal,
  ) => Promise<BrowserRealtimeCredentials>;
  createConnection?: (options: TransportOptions) => RealtimeTransport;
  maxReconnectAttempts?: number;
  reconnectDelayMs?: number;
  /**
   * Called when a pause threshold is reached; returns the steering note to send
   * (composed by the conversation engine) or null to skip.
   */
  onPauseAction?: (action: PauseAction) => string | null;
  /** Clock for pause timing (tests). */
  now?: () => number;
  pauseCheckIntervalMs?: number;
}

type Listener = () => void;
type Connection = ReturnType<NonNullable<SessionControllerOptions["createConnection"]>>;

/**
 * Framework-agnostic classroom session: microphone → credentials → WebRTC →
 * live transcript, with bounded automatic reconnection. Exposes
 * `subscribe`/`getSnapshot` for React's `useSyncExternalStore`.
 *
 * Privacy: `end()` always stops the microphone and the connection; nothing
 * here records or stores audio.
 */
export class RealtimeSessionController {
  private readonly options: SessionControllerOptions;
  private readonly listeners = new Set<Listener>();
  private snapshot: ClassroomSnapshot = {
    phase: "idle",
    transcript: initialTranscriptState,
    failure: null,
    muted: false,
    plan: null,
    reconnectAttempts: 0,
    providerErrors: 0,
    pause: initialPauseState(),
    speechSpeed: null,
    remoteStream: null,
    outOfBand: {},
    provider: null,
    learnerTurnOpen: false,
  };
  private teacherAudioMuted = false;
  private pauseTimer: ReturnType<typeof setInterval> | null = null;
  private microphone: MediaStream | null = null;
  private connection: Connection | null = null;
  /** Incremented on every (re)connect and on end(): stale callbacks are ignored. */
  private generation = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private outOfBandTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(options: SessionControllerOptions) {
    this.options = options;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ClassroomSnapshot => this.snapshot;

  /**
   * Starts, retries after a failure, or rejoins after `end()` (e.g. the route
   * was hidden). When a transcript exists, it is replayed to the new
   * provider session so the teacher keeps the context.
   */
  async start(): Promise<void> {
    const { phase } = this.snapshot;
    if (phase !== "idle" && phase !== "failed" && phase !== "ended") return;
    this.update({ phase: "requesting_microphone", failure: null, reconnectAttempts: 0 });
    const generation = ++this.generation;

    try {
      this.microphone ??= await (this.options.requestMicrophone ?? (() => requestMicrophone()))();
    } catch (error) {
      if (generation !== this.generation) return;
      this.update({
        phase: "failed",
        failure: { kind: "microphone", code: toMicrophoneError(error).code },
      });
      return;
    }
    if (generation !== this.generation) {
      this.releaseMicrophone();
      return;
    }
    this.applyMute();
    await this.connect(generation, this.snapshot.transcript.turns.length > 0 ? "rejoin" : "first");
  }

  /** Sends a client event if live. */
  send(event: RealtimeClientEvent): boolean {
    return this.snapshot.phase === "live" && (this.connection?.send(event) ?? false);
  }

  /** Steering note (repeat, slow down, explain…) followed by a teacher reply. */
  steer(note: string): boolean {
    // Only one response can be active: stop the current one first.
    if (this.snapshot.transcript.activeResponseId) this.interrupt();
    return this.send(steeringNote(note)) && this.send(createResponse());
  }

  /**
   * Asks for an out-of-band text answer (nothing is spoken or added to the
   * conversation). Only while live and while the teacher is not replying, so
   * it never competes with a spoken response. One request per purpose at a time.
   */
  requestOutOfBand(purpose: string, instructions: string): boolean {
    const { transcript, outOfBand } = this.snapshot;
    if (transcript.activeResponseId || transcript.teacherSpeaking) return false;
    if (outOfBand[purpose]?.status === "pending") return false;
    if (!this.send(outOfBandTextResponse(purpose, instructions))) return false;
    this.setOutOfBand(purpose, { status: "pending" });
    clearTimeout(this.outOfBandTimers.get(purpose));
    this.outOfBandTimers.set(
      purpose,
      setTimeout(() => {
        if (this.snapshot.outOfBand[purpose]?.status === "pending") {
          this.setOutOfBand(purpose, { status: "failed" });
        }
      }, OUT_OF_BAND_TIMEOUT_MS),
    );
    return true;
  }

  private setOutOfBand(purpose: string, state: OutOfBandState): void {
    this.update({ outOfBand: { ...this.snapshot.outOfBand, [purpose]: state } });
  }

  /** "I've finished": the teacher answers now instead of waiting for silence. */
  finishSpeaking(): boolean {
    if (this.snapshot.phase !== "live") return false;
    return this.connection?.endTurn?.() ?? false;
  }

  /** Stops the teacher mid-sentence (manual interrupt). */
  interrupt(): void {
    const responseId = this.snapshot.transcript.activeResponseId ?? undefined;
    for (const event of interruptTeacher(responseId)) this.send(event);
  }

  /** Applies a new teacher speed ("Slow down"). */
  setSpeechSpeed(speed: number): boolean {
    const sent = this.send(updateSpeechSpeed(speed));
    if (sent) this.update({ speechSpeed: speed });
    return sent;
  }

  /**
   * Silences our playback of the teacher's voice when an avatar plays it
   * itself (in sync with its video), to avoid hearing it twice.
   */
  setTeacherAudioMuted(muted: boolean): void {
    this.teacherAudioMuted = muted;
    if (this.audio) this.audio.muted = muted;
    const { audioElement } = this.options;
    if (audioElement && typeof audioElement !== "function") audioElement.muted = muted;
  }

  setMuted(muted: boolean): void {
    this.update({ muted });
    this.applyMute();
  }

  /**
   * Closes the connection and releases the microphone. Safe to call at any
   * time; a no-op before anything was started (React StrictMode double
   * effects) and after it already ended.
   */
  end(): void {
    if (this.snapshot.phase === "idle" || this.snapshot.phase === "ended") return;
    this.generation++;
    this.stopPauseTimer();
    this.clearReconnectTimer();
    for (const timer of this.outOfBandTimers.values()) clearTimeout(timer);
    this.outOfBandTimers.clear();
    this.connection?.close();
    this.connection = null;
    this.releaseMicrophone();
    this.update({ phase: "ended", learnerTurnOpen: false });
  }

  /**
   * - first: brand-new conversation; the teacher greets.
   * - rejoin: the learner came back after leaving; history is replayed.
   * - reconnect: automatic recovery after a drop; history is replayed.
   */
  private async connect(generation: number, mode: "first" | "rejoin" | "reconnect"): Promise<void> {
    const microphone = this.microphone;
    if (!microphone) return;
    if (mode !== "reconnect") this.update({ phase: "connecting" });
    const isReconnect = mode === "reconnect";

    const fetchCredentials =
      this.options.fetchCredentials ??
      ((sessionId: string, signal: AbortSignal) => fetchRealtimeCredentials(sessionId, { signal }));
    const createConnection =
      this.options.createConnection ?? ((options) => new ProviderConnection(options));
    const getCredentials = async (signal: AbortSignal) => {
      const credentials = await fetchCredentials(this.options.sessionId, signal);
      if (generation === this.generation) {
        this.update({
          plan: credentials.plan,
          provider: credentials.provider,
          speechSpeed: this.snapshot.speechSpeed ?? credentials.plan.speechSpeed,
        });
      }
      return credentials;
    };

    const connection = createConnection({
      stream: microphone,
      audioElement: this.resolveAudioElement(),
      onRemoteStream: (stream) => {
        if (generation === this.generation || stream === null)
          this.update({ remoteStream: stream });
      },
      getCredentials,
      getClientSecret: async (signal) => (await getCredentials(signal)).clientSecret,
      onVoiceActivity: (speaking) => {
        if (generation !== this.generation) return;
        const pause = pauseReducer(this.snapshot.pause, {
          type: speaking ? "learner_started" : "learner_stopped",
          at: this.now(),
        });
        this.update({ pause, learnerTurnOpen: speaking });
      },
      onEvent: (event) => {
        if (generation === this.generation) this.handleEvent(event);
      },
      onStatusChange: (status) => {
        if (generation !== this.generation) return;
        if (status === "failed" && this.snapshot.phase === "live") this.scheduleReconnect();
      },
    });
    this.connection = connection;

    try {
      await connection.connect();
    } catch (error) {
      if (generation !== this.generation) return;
      this.connection = null;
      const failure = toFailure(error);
      const retryable =
        failure.kind === "connection" || !PERMANENT_CREDENTIAL_CODES.has(failure.code);
      if (isReconnect && retryable) {
        this.scheduleReconnect();
        return;
      }
      this.stopPauseTimer();
      this.releaseMicrophone();
      this.update({ phase: "failed", failure });
      return;
    }
    if (generation !== this.generation) return;

    this.update({ phase: "live" });
    this.startPauseTimer();
    if (mode !== "first") {
      const history = this.snapshot.transcript.turns.filter(
        (turn) => turn.status === "final" && turn.text,
      );
      for (const event of restoreHistory(history)) connection.send(event);
      connection.send(steeringNote(RECONNECTED_NOTE));
    }
    // The teacher speaks first (greeting, or welcome back).
    connection.send(createResponse());
  }

  private scheduleReconnect(): void {
    this.stopPauseTimer();
    const attempts = this.snapshot.reconnectAttempts;
    this.connection?.close();
    this.connection = null;
    if (attempts >= (this.options.maxReconnectAttempts ?? 2)) {
      this.releaseMicrophone();
      this.update({ phase: "failed", failure: { kind: "connection", code: "transport" } });
      return;
    }
    const generation = ++this.generation;
    this.update({
      phase: "reconnecting",
      learnerTurnOpen: false,
      reconnectAttempts: attempts + 1,
      transcript: {
        ...this.snapshot.transcript,
        teacherSpeaking: false,
        learnerSpeaking: false,
        activeResponseId: null,
      },
    });
    this.clearReconnectTimer();
    this.reconnectTimer = setTimeout(
      () => {
        this.reconnectTimer = null;
        void this.connect(generation, "reconnect");
      },
      this.options.reconnectDelayMs ?? 1000 * (attempts + 1),
    );
  }

  private handleEvent(event: RealtimeEvent): void {
    if (event.type === "error") {
      this.update({ providerErrors: this.snapshot.providerErrors + 1 });
      return;
    }
    // Out-of-band answers are not the teacher speaking: keep them out of the
    // transcript, the active-response tracking and the pause monitor.
    if (event.type === "response.created" || event.type === "response.done") {
      const purpose = event.response.metadata?.purpose;
      if (purpose && purpose in this.snapshot.outOfBand) {
        if (event.type === "response.done") {
          const text = (event.response.output ?? [])
            .flatMap((item) => item.content ?? [])
            .map((part) => part.text ?? part.transcript ?? "")
            .join("")
            .trim();
          clearTimeout(this.outOfBandTimers.get(purpose));
          this.setOutOfBand(
            purpose,
            event.response.status === "completed" && text
              ? { status: "done", text }
              : { status: "failed" },
          );
        }
        return;
      }
    }
    const signal = toPauseSignal(event, this.now());
    const pause = signal ? pauseReducer(this.snapshot.pause, signal) : this.snapshot.pause;
    const transcript = transcriptReducer(this.snapshot.transcript, event);
    if (transcript !== this.snapshot.transcript || pause !== this.snapshot.pause) {
      this.update({ transcript, pause });
    }
  }

  private now(): number {
    return (this.options.now ?? Date.now)();
  }

  private startPauseTimer(): void {
    this.stopPauseTimer();
    if (!this.options.onPauseAction) return;
    this.pauseTimer = setInterval(
      () => this.checkPauses(),
      this.options.pauseCheckIntervalMs ?? 500,
    );
  }

  private stopPauseTimer(): void {
    if (this.pauseTimer) clearInterval(this.pauseTimer);
    this.pauseTimer = null;
  }

  private checkPauses(): void {
    const { phase, plan, pause } = this.snapshot;
    if (phase !== "live" || !plan) return;
    const action = duePauseAction(pause, this.now(), plan.pauses);
    if (!action) return;
    const note = this.options.onPauseAction?.(action);
    if (note && this.steer(note)) {
      this.update({ pause: markPauseActionSent(this.snapshot.pause, action) });
      return;
    }
    // Skipped (not allowed in this mode, or not sent): don't retry it every tick.
    this.update({
      pause: {
        ...this.snapshot.pause,
        nudged: true,
        helped: this.snapshot.pause.helped || action === "help",
      },
    });
  }

  private audio: HTMLAudioElement | null = null;

  private resolveAudioElement(): HTMLAudioElement {
    const { audioElement } = this.options;
    if (typeof audioElement === "function") return audioElement();
    if (audioElement) return audioElement;
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.autoplay = true;
      this.audio.muted = this.teacherAudioMuted;
    }
    return this.audio;
  }

  private applyMute(): void {
    for (const track of this.microphone?.getAudioTracks() ?? [])
      track.enabled = !this.snapshot.muted;
  }

  private releaseMicrophone(): void {
    stopMediaStream(this.microphone);
    this.microphone = null;
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private update(patch: Partial<ClassroomSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }
}

function toFailure(error: unknown): ClassroomFailure {
  const cause =
    error instanceof RealtimeConnectionError && error.code === "credentials" ? error.cause : error;
  if (cause instanceof CredentialsError) {
    const missing = cause.details?.missing;
    return {
      kind: "credentials",
      code: cause.code,
      message: cause.message,
      ...(Array.isArray(missing)
        ? { missing: missing.filter((item) => typeof item === "string") }
        : {}),
    };
  }
  if (cause instanceof MicrophoneError) return { kind: "microphone", code: cause.code };
  if (error instanceof RealtimeConnectionError) return { kind: "connection", code: error.code };
  return { kind: "connection", code: "transport" };
}

/** Speaking signals for the pause monitor. */
function toPauseSignal(event: RealtimeEvent, at: number): PauseSignal | null {
  switch (event.type) {
    case "response.created":
      return { type: "response_started", at };
    case "response.done":
      return { type: "response_finished", at };
    case "output_audio_buffer.started":
      return { type: "teacher_started", at };
    case "output_audio_buffer.stopped":
    case "output_audio_buffer.cleared":
      return { type: "teacher_stopped", at };
    case "input_audio_buffer.speech_started":
      return { type: "learner_started", at };
    case "input_audio_buffer.speech_stopped":
      return { type: "learner_stopped", at };
    default:
      return null;
  }
}
