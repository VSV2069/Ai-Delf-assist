import type { RealtimeClientEvent } from "./client-events";
import {
  RealtimeConnection,
  RealtimeConnectionError,
  type RealtimeConnectionOptions,
} from "./connection";
import type { BrowserRealtimeCredentials } from "./credentials";
import { GeminiLiveConnection } from "./gemini-connection";
import { GEMINI_LIVE_API_VERSION } from "./gemini-protocol";

/** What the session controller gives a transport. */
export interface TransportOptions extends RealtimeConnectionOptions {
  /** Server-minted credentials (provider, secret, model); called once per `connect`. */
  getCredentials: (signal: AbortSignal) => Promise<BrowserRealtimeCredentials>;
}

export interface RealtimeTransport {
  connect(): Promise<void>;
  send(event: RealtimeClientEvent): boolean;
  close(): void;
  /** Ends the learner's turn now, where the device decides turns (Gemini). */
  endTurn?(): boolean;
}

/**
 * Asks our server for credentials, then opens the transport of the provider
 * the server chose: OpenAI Realtime (WebRTC) or Gemini Live (WebSocket). The
 * server decides — the browser never picks a provider or holds a permanent key.
 */
export class ProviderConnection implements RealtimeTransport {
  private readonly options: TransportOptions;
  private readonly abort = new AbortController();
  private inner: RealtimeTransport | null = null;

  constructor(options: TransportOptions) {
    this.options = options;
  }

  async connect(): Promise<void> {
    let credentials: BrowserRealtimeCredentials;
    try {
      credentials = await this.options.getCredentials(this.abort.signal);
    } catch (cause) {
      throw new RealtimeConnectionError("credentials", { cause });
    }
    if (this.abort.signal.aborted) return;
    const inner: RealtimeTransport =
      credentials.provider === "gemini"
        ? new GeminiLiveConnection({
            ...this.options,
            getCredentials: async () => ({
              token: credentials.clientSecret,
              model: credentials.model,
              apiVersion: credentials.apiVersion ?? GEMINI_LIVE_API_VERSION,
            }),
          })
        : new RealtimeConnection({
            ...this.options,
            getClientSecret: async () => credentials.clientSecret,
          });
    this.inner = inner;
    await inner.connect();
  }

  send(event: RealtimeClientEvent): boolean {
    return this.inner?.send(event) ?? false;
  }

  close(): void {
    this.abort.abort();
    this.inner?.close();
  }

  endTurn(): boolean {
    return this.inner?.endTurn?.() ?? false;
  }
}
