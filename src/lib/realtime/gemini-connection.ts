import type { RealtimeClientEvent } from "./client-events";
import { RealtimeConnectionError, type ConnectionStatus } from "./connection";
import type { RealtimeEvent } from "./events";
import {
  audioMessage,
  activityEndMessage,
  activityStartMessage,
  classroomNote,
  clientContentMessage,
  durationToMs,
  GEMINI_INPUT_SAMPLE_RATE,
  GeminiEventTranslator,
  geminiLiveUrl,
  parseGeminiMessage,
  setupMessage,
  START_NOTE,
  type GeminiClientMessage,
  type GeminiContentTurn,
  type GeminiServerMessage,
  type TeacherAudioChunk,
  type TranslatorOutput,
} from "./gemini-protocol";
import { base64ToBytes, encodeMicrophoneChunk, pcm16ToFloat } from "./pcm";
import { rms, VoiceActivityDetector } from "./voice-activity";

/** Same-origin AudioWorklet that hands microphone blocks to the main thread. */
export const PCM_CAPTURE_WORKLET_URL = "/worklets/pcm-capture.js";
const CONNECT_TIMEOUT_MS = 15_000;
/** Small jitter buffer before the first chunk of a reply plays. */
const PLAYBACK_LEAD_SECONDS = 0.06;
/** A gap shorter than this between chunks is not "the teacher stopped". */
const STOP_DEBOUNCE_MS = 250;
const CONTINUE_NOTE = "Please continue the conversation.";
/**
 * The learner's turn ends after this much silence (owner request: "wait until
 * I finish; answer after ~10 s of silence") or at once with "I've finished".
 */
export const TURN_END_SILENCE_MS = 10_000;
/** Audio kept from just before speech is detected, so first syllables aren't lost. */
const PRE_ROLL_MS = 500;
/** Below this loudness a block counts as silence for the end of the turn. */
const SILENCE_LEVEL = 0.012;

export interface GeminiCredentials {
  /** Ephemeral token name (`auth_tokens/…`) minted by our server. */
  token: string;
  model: string;
  apiVersion: string;
}

export interface GeminiLiveConnectionOptions {
  /** Fresh, server-minted token (called once per `connect`). */
  getCredentials: (signal: AbortSignal) => Promise<GeminiCredentials>;
  /** Microphone stream. Owned by the caller, who must stop it. */
  stream: MediaStream;
  /** Plays the teacher's voice (a MediaStream from Web Audio). */
  audioElement: HTMLAudioElement;
  onEvent: (event: RealtimeEvent) => void;
  onStatusChange?: (status: ConnectionStatus, error?: RealtimeConnectionError) => void;
  onInvalidMessage?: () => void;
  /** The teacher's voice stream (for avatars: lip-sync and audio level). */
  onRemoteStream?: (stream: MediaStream | null) => void;
  /** Local voice activity of the learner (see `VoiceActivityDetector`). */
  onVoiceActivity?: (speaking: boolean) => void;
  createWebSocket?: (url: string) => WebSocket;
  createAudioContext?: () => AudioContext;
  connectTimeoutMs?: number;
  now?: () => number;
}

/** Teacher audio: 24 kHz PCM chunks scheduled back to back into a MediaStream. */
class TeacherAudioPlayer {
  readonly stream: MediaStream;
  private readonly context: AudioContext;
  private readonly output: GainNode;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private endsAt = 0;
  private playingResponse: string | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly onEvent: (event: RealtimeEvent) => void;

  constructor(context: AudioContext, onEvent: (event: RealtimeEvent) => void) {
    this.context = context;
    this.onEvent = onEvent;
    const destination = context.createMediaStreamDestination();
    this.output = context.createGain();
    this.output.connect(destination);
    this.stream = destination.stream;
  }

  enqueue(chunk: TeacherAudioChunk): void {
    const samples = pcm16ToFloat(base64ToBytes(chunk.data));
    if (samples.length === 0) return;
    const buffer = this.context.createBuffer(1, samples.length, chunk.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.output);
    const startAt = Math.max(this.context.currentTime + PLAYBACK_LEAD_SECONDS, this.endsAt);
    source.start(startAt);
    this.endsAt = startAt + buffer.duration;
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      if (this.sources.size === 0) this.scheduleStopped();
    };
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = null;
    if (this.playingResponse !== chunk.responseId) {
      this.playingResponse = chunk.responseId;
      this.onEvent({ type: "output_audio_buffer.started", response_id: chunk.responseId });
    }
  }

  /** True while teacher audio is queued or playing. */
  get isPlaying(): boolean {
    return this.sources.size > 0;
  }

  /** Stops and drops everything queued (no "stopped" event: the caller reports "cleared"). */
  clear(): void {
    for (const source of this.sources) {
      source.onended = null;
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
      source.disconnect();
    }
    this.sources.clear();
    this.endsAt = 0;
    this.playingResponse = null;
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = null;
  }

  private scheduleStopped(): void {
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = setTimeout(() => {
      this.stopTimer = null;
      const responseId = this.playingResponse;
      if (this.sources.size > 0 || !responseId) return;
      this.playingResponse = null;
      this.onEvent({ type: "output_audio_buffer.stopped", response_id: responseId });
    }, STOP_DEBOUNCE_MS);
  }
}

/**
 * Browser ↔ Gemini Live over a WebSocket, authenticated with a short-lived
 * token our server minted with the session configuration locked inside it
 * (the API key and the teacher instructions never reach the browser).
 * Microphone audio goes out as 16 kHz PCM; the model's 24 kHz PCM is played
 * through a MediaStream. Server messages are translated into the same events
 * the OpenAI transport produces, so the classroom and exam runner are shared.
 *
 * Privacy: audio is streamed and dropped — nothing is recorded or stored.
 * `close()` releases Web Audio but never stops the caller's microphone.
 */
export class GeminiLiveConnection {
  private readonly options: GeminiLiveConnectionOptions;
  private readonly abort = new AbortController();
  private readonly translator = new GeminiEventTranslator();
  private currentStatus: ConnectionStatus = "idle";
  private credentials: GeminiCredentials | null = null;
  private socket: WebSocket | null = null;
  /** `setupComplete` received on the current socket. */
  private ready = false;
  private resumptionHandle: string | null = null;
  private resuming = false;
  private goAwayPending = false;
  private resumeTimer: ReturnType<typeof setTimeout> | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private context: AudioContext | null = null;
  private player: TeacherAudioPlayer | null = null;
  private capture: { source: MediaStreamAudioSourceNode; node: AudioWorkletNode } | null = null;
  private readonly voice = new VoiceActivityDetector();
  /** Louder bar while the teacher's voice plays, so echo doesn't start a turn. */
  private readonly bargeIn = new VoiceActivityDetector({ startThreshold: 0.06, minSpeechMs: 300 });
  private turnOpen = false;
  private lastSpeechAt = 0;
  private preRoll: string[] = [];
  private startedAt = 0;
  private requested = false;
  private pendingHistory: GeminiContentTurn[] = [];
  private pendingNotes: string[] = [];
  private resumeOnGesture: (() => void) | null = null;

  constructor(options: GeminiLiveConnectionOptions) {
    this.options = options;
  }

  get status(): ConnectionStatus {
    return this.currentStatus;
  }

  /** Resolves once the session is set up and audio flows; rejects with RealtimeConnectionError. */
  async connect(): Promise<void> {
    if (this.currentStatus !== "idle") throw new Error("connect() can only be called once");
    this.setStatus("connecting");
    try {
      try {
        this.credentials = await this.options.getCredentials(this.abort.signal);
      } catch (cause) {
        throw new RealtimeConnectionError("credentials", { cause });
      }
      if (this.isClosing) return;
      await this.openSocket();
      if (this.isClosing) return;
      await this.startAudio();
      if (this.isClosing) return;
      this.startedAt = this.now();
      this.tickTimer = setInterval(() => this.apply(this.translator.tick(this.elapsed())), 500);
      this.setStatus("connected");
    } catch (error) {
      if (this.isClosing) return;
      const failure =
        error instanceof RealtimeConnectionError
          ? error
          : new RealtimeConnectionError("transport", { cause: error });
      this.fail(failure);
      throw failure;
    }
  }

  /**
   * Accepts the classroom's (OpenAI-shaped) client events and maps them to
   * Gemini messages. Returns false for what Gemini Live can't do
   * (out-of-band text answers) or when not connected.
   */
  send(event: RealtimeClientEvent): boolean {
    if (this.currentStatus !== "connected" || !this.ready) return false;
    switch (event.type) {
      case "conversation.item.create": {
        const item = event.item;
        if (item.type !== "message") return false;
        const text = item.content
          .map((part) => ("text" in part && typeof part.text === "string" ? part.text : ""))
          .join(" ")
          .trim();
        if (!text) return false;
        if (item.role === "system") this.pendingNotes.push(text);
        else
          this.pendingHistory.push({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text }],
          });
        return true;
      }
      case "response.create": {
        // Out-of-band answers (`conversation: "none"`) don't exist in Gemini Live.
        if (event.response?.conversation === "none") return false;
        const note =
          this.pendingNotes.length > 0
            ? this.pendingNotes.join("\n")
            : this.requested
              ? CONTINUE_NOTE
              : START_NOTE;
        const turns: GeminiContentTurn[] = [
          ...this.pendingHistory,
          { role: "user", parts: [{ text: classroomNote(note) }] },
        ];
        this.pendingHistory = [];
        this.pendingNotes = [];
        this.requested = true;
        this.translator.expectNoteResponse();
        return this.sendMessage(clientContentMessage(turns, true));
      }
      case "response.cancel":
        // Gemini has no cancel message: the reply is dropped locally
        // (output_audio_buffer.clear) and the next note interrupts it.
        return true;
      case "output_audio_buffer.clear":
        this.apply(this.translator.cancelActive());
        return true;
      case "session.update": {
        const session = event.session;
        const speed = session.type === "realtime" ? session.audio?.output?.speed : undefined;
        if (typeof speed !== "number") return false;
        const percent = Math.round(speed * 100);
        this.pendingNotes.push(
          `From now on, speak at about ${percent}% of your normal pace${speed < 1 ? ", slowly and clearly" : ""}.`,
        );
        return true;
      }
      default:
        return false;
    }
  }

  /** Tears everything down. Safe to call at any time, repeatedly. */
  close(): void {
    if (this.currentStatus === "closed") return;
    this.abort.abort();
    this.teardown();
    this.setStatus("closed");
  }

  private get isClosing(): boolean {
    return this.abort.signal.aborted;
  }

  private now(): number {
    return (this.options.now ?? (() => performance.now()))();
  }

  private elapsed(): number {
    return this.now() - this.startedAt;
  }

  private sendMessage(message: GeminiClientMessage): boolean {
    const socket = this.socket;
    if (!socket || socket.readyState !== WebSocket.OPEN || !this.ready) return false;
    socket.send(JSON.stringify(message));
    return true;
  }

  /** Opens a socket and waits for `setupComplete` (a new session, or a resumed one). */
  private openSocket(resumptionHandle?: string): Promise<void> {
    const credentials = this.credentials;
    if (!credentials) return Promise.reject(new RealtimeConnectionError("credentials"));
    const create = this.options.createWebSocket ?? ((url: string) => new WebSocket(url));
    let socket: WebSocket;
    try {
      socket = create(geminiLiveUrl(credentials.token, credentials.apiVersion));
    } catch (cause) {
      return Promise.reject(new RealtimeConnectionError("network", { cause }));
    }
    socket.binaryType = "arraybuffer";
    this.socket = socket;
    this.ready = false;

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new RealtimeConnectionError("transport"));
        socket.close();
      }, this.options.connectTimeoutMs ?? CONNECT_TIMEOUT_MS);
      this.abort.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });

      socket.onopen = () => {
        socket.send(JSON.stringify(setupMessage(credentials.model, resumptionHandle)));
      };
      socket.onmessage = (frame: MessageEvent) => {
        if (socket !== this.socket) return;
        const message = parseGeminiMessage(frame.data);
        if (!message) {
          this.options.onInvalidMessage?.();
          return;
        }
        if (!this.ready) {
          if (!message.setupComplete) return;
          this.ready = true;
          clearTimeout(timer);
          resolve();
          // Announce the session once, like OpenAI's session.created.
          if (resumptionHandle) return;
        }
        this.handleMessage(message);
      };
      socket.onerror = () => {
        // A close event always follows; it decides what happens.
      };
      socket.onclose = (event: CloseEvent) => {
        clearTimeout(timer);
        if (socket !== this.socket) return;
        if (!this.ready) {
          reject(new RealtimeConnectionError("setup", { cause: { code: event.code } }));
          return;
        }
        this.ready = false;
        this.onUnexpectedClose();
      };
    });
  }

  private handleMessage(message: GeminiServerMessage): void {
    const update = message.sessionResumptionUpdate;
    if (update?.resumable && update.newHandle) this.resumptionHandle = update.newHandle;

    this.apply(this.translator.translate(message, this.elapsed()));

    if (message.goAway) {
      // The server resets connections every ~10 minutes: resume between turns.
      this.goAwayPending = true;
      if (!this.translator.activeResponseId) {
        void this.resume();
      } else {
        const left = durationToMs(message.goAway.timeLeft) ?? 5000;
        if (this.resumeTimer) clearTimeout(this.resumeTimer);
        this.resumeTimer = setTimeout(() => void this.resume(), Math.max(0, left - 1500));
      }
    } else if (this.goAwayPending && message.serverContent?.turnComplete) {
      void this.resume();
    }
  }

  private apply(output: TranslatorOutput): void {
    if (output.clearPlayback) this.player?.clear();
    for (const event of output.events) this.options.onEvent(event);
    for (const chunk of output.audio) this.player?.enqueue(chunk);
  }

  private onUnexpectedClose(): void {
    if (this.isClosing || this.resuming) return;
    if (this.resumptionHandle) {
      void this.resume();
      return;
    }
    this.fail(new RealtimeConnectionError("transport"));
  }

  /** Continues the same Gemini session on a new connection (same token, session handle). */
  private async resume(): Promise<void> {
    if (this.resuming || this.isClosing || this.currentStatus !== "connected") return;
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    this.resumeTimer = null;
    this.goAwayPending = false;
    const handle = this.resumptionHandle;
    if (!handle) return; // The server will close; the controller reconnects with history.
    this.resuming = true;
    // A turn open on the old connection can't continue on the new one.
    if (this.turnOpen) this.options.onVoiceActivity?.(false);
    this.turnOpen = false;
    this.preRoll = [];
    this.detachSocket();
    this.apply(this.translator.reset(this.elapsed()));
    try {
      await this.openSocket(handle);
    } catch (error) {
      if (!this.isClosing) {
        this.fail(
          error instanceof RealtimeConnectionError
            ? error
            : new RealtimeConnectionError("transport"),
        );
      }
    } finally {
      this.resuming = false;
    }
  }

  private async startAudio(): Promise<void> {
    const context = (this.options.createAudioContext ?? (() => new AudioContext()))();
    this.context = context;
    // Autoplay policies may start the context suspended; the learner clicked
    // "Join", so resuming normally works. Otherwise the next tap resumes it.
    if (context.state === "suspended") {
      await context.resume().catch(() => {});
      if (context.state === "suspended" && typeof window !== "undefined") {
        const resumeOnGesture = () => void context.resume().catch(() => {});
        this.resumeOnGesture = resumeOnGesture;
        window.addEventListener("pointerdown", resumeOnGesture, { once: true });
      }
    }

    const player = new TeacherAudioPlayer(context, (event) => this.options.onEvent(event));
    this.player = player;
    const audio = this.options.audioElement;
    audio.srcObject = player.stream;
    const playing: unknown = audio.play?.();
    if (playing instanceof Promise) playing.catch(() => {});
    this.options.onRemoteStream?.(player.stream);

    await context.audioWorklet.addModule(PCM_CAPTURE_WORKLET_URL);
    if (this.isClosing) return;
    const source = context.createMediaStreamSource(this.options.stream);
    const node = new AudioWorkletNode(context, "pcm-capture", {
      numberOfInputs: 1,
      numberOfOutputs: 0,
      channelCount: 1,
      channelCountMode: "explicit",
    });
    node.port.onmessage = (message: MessageEvent) => {
      if (message.data instanceof Float32Array) this.onMicrophoneBlock(message.data);
    };
    source.connect(node);
    this.capture = { source, node };
  }

  /**
   * Microphone block → Gemini, with turn boundaries decided here: speech opens
   * the learner's turn (with a short pre-roll), and the turn closes only after
   * `TURN_END_SILENCE_MS` of silence, on "I've finished", or on mute. Between
   * turns nothing is sent. Loudness only; no audio is kept beyond the pre-roll.
   */
  private onMicrophoneBlock(samples: Float32Array): void {
    if (!this.ready || !this.context) return;
    const live = this.options.stream
      .getAudioTracks()
      .some((track) => track.enabled && track.readyState === "live");
    if (!live) {
      this.endTurn();
      this.preRoll = [];
      return;
    }
    const blockMs = (samples.length / this.context.sampleRate) * 1000;
    const chunk = encodeMicrophoneChunk(samples, this.context.sampleRate, GEMINI_INPUT_SAMPLE_RATE);
    const now = this.now();

    if (!this.turnOpen) {
      this.preRoll.push(chunk);
      const keep = Math.max(1, Math.ceil(PRE_ROLL_MS / blockMs));
      if (this.preRoll.length > keep) this.preRoll.splice(0, this.preRoll.length - keep);
      const detector = this.player?.isPlaying ? this.bargeIn : this.voice;
      if (detector.push(samples, blockMs) !== "started") return;
      this.voice.reset();
      this.bargeIn.reset();
      this.turnOpen = true;
      this.lastSpeechAt = now;
      this.sendMessage(activityStartMessage());
      for (const buffered of this.preRoll) this.sendMessage(audioMessage(buffered));
      this.preRoll = [];
      this.options.onVoiceActivity?.(true);
      return;
    }

    this.sendMessage(audioMessage(chunk));
    if (rms(samples) >= SILENCE_LEVEL) this.lastSpeechAt = now;
    else if (now - this.lastSpeechAt >= TURN_END_SILENCE_MS) this.endTurn();
  }

  /**
   * Ends the learner's turn now ("I've finished", mute, or the long silence):
   * Gemini then answers what was said. Returns false when no turn is open.
   */
  endTurn(): boolean {
    if (!this.turnOpen) return false;
    this.turnOpen = false;
    this.sendMessage(activityEndMessage());
    this.options.onVoiceActivity?.(false);
    return true;
  }

  private fail(error: RealtimeConnectionError): void {
    if (this.currentStatus === "failed" || this.currentStatus === "closed") return;
    this.abort.abort();
    this.teardown();
    this.setStatus("failed", error);
  }

  private detachSocket(): void {
    const socket = this.socket;
    this.socket = null;
    this.ready = false;
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
      socket.close(1000);
    }
  }

  private teardown(): void {
    this.turnOpen = false;
    this.preRoll = [];
    if (this.resumeTimer) clearTimeout(this.resumeTimer);
    if (this.tickTimer) clearInterval(this.tickTimer);
    this.resumeTimer = null;
    this.tickTimer = null;
    this.detachSocket();
    if (this.capture) {
      this.capture.node.port.onmessage = null;
      this.capture.source.disconnect();
      this.capture.node.disconnect();
      this.capture = null;
    }
    this.player?.clear();
    this.player = null;
    if (this.resumeOnGesture && typeof window !== "undefined") {
      window.removeEventListener("pointerdown", this.resumeOnGesture);
    }
    this.resumeOnGesture = null;
    const context = this.context;
    this.context = null;
    if (context && context.state !== "closed") void context.close().catch(() => {});
    this.options.audioElement.srcObject = null;
    this.options.onRemoteStream?.(null);
  }

  private setStatus(status: ConnectionStatus, error?: RealtimeConnectionError): void {
    this.currentStatus = status;
    this.options.onStatusChange?.(status, error);
  }
}
