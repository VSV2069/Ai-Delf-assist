import type { RealtimeClientEvent } from "./client-events";
import { parseServerMessage, type RealtimeEvent } from "./events";

/**
 * Browser ↔ OpenAI Realtime over WebRTC. Audio flows directly between the
 * browser and OpenAI on the peer connection; JSON events use the
 * `oai-events` data channel. The SDP exchange mirrors the official SDK's
 * `realtime.calls.create({ sdp })`: POST {base}/realtime/calls with the raw
 * offer as `application/sdp`, authenticated with the short-lived client
 * secret (never the permanent API key). See docs/AI_SYSTEM.md §1.
 */
export const REALTIME_API_BASE_URL = "https://api.openai.com/v1";
export const DATA_CHANNEL_LABEL = "oai-events";
const CONNECT_TIMEOUT_MS = 15_000;

export type ConnectionStatus = "idle" | "connecting" | "connected" | "closed" | "failed";

export type ConnectionErrorCode =
  /** Our server refused or could not mint a credential (see `cause`). */
  | "credentials"
  /** OpenAI rejected the SDP offer (status in `httpStatus`). */
  | "sdp_exchange"
  /** Network failure reaching OpenAI. */
  | "network"
  /** Gemini closed the WebSocket before the session was set up (token refused or expired). */
  | "setup"
  /** The peer connection or data channel failed or timed out. */
  | "transport";

export class RealtimeConnectionError extends Error {
  readonly code: ConnectionErrorCode;
  readonly httpStatus?: number;

  constructor(code: ConnectionErrorCode, options: { cause?: unknown; httpStatus?: number } = {}) {
    super(`Realtime connection failed (${code})`, { cause: options.cause });
    this.name = "RealtimeConnectionError";
    this.code = code;
    this.httpStatus = options.httpStatus;
  }
}

export interface RealtimeConnectionOptions {
  /** Returns a fresh client secret (called once per `connect`). */
  getClientSecret: (signal: AbortSignal) => Promise<string>;
  /** Microphone stream. Owned by the caller, who must stop it. */
  stream: MediaStream;
  /** Plays the teacher's voice. */
  audioElement: HTMLAudioElement;
  onEvent: (event: RealtimeEvent) => void;
  onStatusChange?: (status: ConnectionStatus, error?: RealtimeConnectionError) => void;
  /** Messages that failed validation (counted, never shown). */
  onInvalidMessage?: () => void;
  /** The teacher's voice stream (for avatars: lip-sync and audio level). */
  onRemoteStream?: (stream: MediaStream | null) => void;
  /**
   * Local microphone voice activity (transports whose provider reports speech
   * late, e.g. Gemini): keeps the pause monitor from treating a long answer as
   * silence. Loudness only; nothing is recorded.
   */
  onVoiceActivity?: (speaking: boolean) => void;
  createPeerConnection?: () => RTCPeerConnection;
  fetch?: typeof fetch;
  baseUrl?: string;
  connectTimeoutMs?: number;
}

export class RealtimeConnection {
  private readonly options: RealtimeConnectionOptions;
  private peer: RTCPeerConnection | null = null;
  private channel: RTCDataChannel | null = null;
  private readonly abort = new AbortController();
  private currentStatus: ConnectionStatus = "idle";

  constructor(options: RealtimeConnectionOptions) {
    this.options = options;
  }

  get status(): ConnectionStatus {
    return this.currentStatus;
  }

  /** Resolves once the event channel is open; rejects with RealtimeConnectionError. */
  async connect(): Promise<void> {
    if (this.currentStatus !== "idle") throw new Error("connect() can only be called once");
    this.setStatus("connecting");
    try {
      await this.establish();
      if (this.isClosing) return;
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

  /** Sends a client event. Returns false when the channel is not open. */
  send(event: RealtimeClientEvent): boolean {
    if (this.channel?.readyState !== "open") return false;
    this.channel.send(JSON.stringify(event));
    return true;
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

  private async establish(): Promise<void> {
    const { signal } = this.abort;
    const doFetch = this.options.fetch ?? fetch;

    let clientSecret: string;
    try {
      clientSecret = await this.options.getClientSecret(signal);
    } catch (cause) {
      throw new RealtimeConnectionError("credentials", { cause });
    }
    if (this.isClosing) return;

    const peer = (this.options.createPeerConnection ?? (() => new RTCPeerConnection()))();
    this.peer = peer;
    peer.ontrack = (event) => {
      const [remote] = event.streams;
      if (!remote) return;
      const audio = this.options.audioElement;
      audio.srcObject = remote;
      // Detached elements need an explicit play(); rejection (autoplay policy) is non-fatal.
      const playing: unknown = audio.play?.();
      if (playing instanceof Promise) playing.catch(() => {});
      this.options.onRemoteStream?.(remote);
    };
    for (const track of this.options.stream.getAudioTracks()) {
      peer.addTrack(track, this.options.stream);
    }
    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "failed" && this.currentStatus === "connected") {
        this.fail(new RealtimeConnectionError("transport"));
      }
    };

    const channel = peer.createDataChannel(DATA_CHANNEL_LABEL);
    this.channel = channel;
    channel.onmessage = (message: MessageEvent) => {
      const parsed = parseServerMessage(message.data);
      if (parsed.kind === "event") this.options.onEvent(parsed.event);
      else if (parsed.kind === "invalid") this.options.onInvalidMessage?.();
    };
    const opened = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new RealtimeConnectionError("transport")),
        this.options.connectTimeoutMs ?? CONNECT_TIMEOUT_MS,
      );
      channel.onopen = () => {
        clearTimeout(timer);
        resolve();
      };
      channel.onclose = () => {
        clearTimeout(timer);
        if (this.currentStatus === "connected") this.fail(new RealtimeConnectionError("transport"));
        else reject(new RealtimeConnectionError("transport"));
      };
      signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
    });
    // Avoid an unhandled rejection if we fail earlier (e.g. during the SDP exchange).
    opened.catch(() => {});

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);

    let response: Response;
    try {
      response = await doFetch(`${this.options.baseUrl ?? REALTIME_API_BASE_URL}/realtime/calls`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${clientSecret}`,
          "Content-Type": "application/sdp",
          Accept: "application/sdp",
        },
        signal,
      });
    } catch (cause) {
      if (this.isClosing) return;
      throw new RealtimeConnectionError("network", { cause });
    }
    if (!response.ok) {
      throw new RealtimeConnectionError("sdp_exchange", { httpStatus: response.status });
    }
    const answer = await response.text();
    if (this.isClosing) return;
    await peer.setRemoteDescription({ type: "answer", sdp: answer });
    await opened;
  }

  private fail(error: RealtimeConnectionError): void {
    if (this.currentStatus === "failed" || this.currentStatus === "closed") return;
    this.abort.abort();
    this.teardown();
    this.setStatus("failed", error);
  }

  private teardown(): void {
    const { channel, peer } = this;
    this.channel = null;
    this.peer = null;
    if (channel) {
      channel.onmessage = null;
      channel.onopen = null;
      channel.onclose = null;
      channel.close();
    }
    if (peer) {
      peer.ontrack = null;
      peer.onconnectionstatechange = null;
      // Stops our senders; the caller still owns (and stops) the microphone stream.
      peer.close();
    }
    this.options.audioElement.srcObject = null;
    this.options.onRemoteStream?.(null);
  }

  private setStatus(status: ConnectionStatus, error?: RealtimeConnectionError): void {
    this.currentStatus = status;
    this.options.onStatusChange?.(status, error);
  }
}
