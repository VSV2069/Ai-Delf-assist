import {
  MAX_MESSAGES_PER_BATCH,
  type TranscriptBatchResult,
  type TranscriptMessage,
} from "@/domain/transcripts";

import type { TranscriptTurn } from "./transcript";

/**
 * Finished turns as storable messages, in transcript order. Learner turns
 * are stored once final; teacher turns once final or interrupted. Turns
 * still streaming, failed transcriptions and empty texts are never sent.
 */
export function toTranscriptMessages(turns: readonly TranscriptTurn[]): TranscriptMessage[] {
  const messages: TranscriptMessage[] = [];
  turns.forEach((turn, sequence) => {
    const text = turn.text.trim();
    if (!text) return;
    if (turn.role === "learner") {
      if (turn.status !== "final") return;
      messages.push({
        providerItemId: turn.id,
        role: "student",
        content: text.slice(0, 8000),
        sequence,
        offsetMs: turn.audioStartMs,
        durationMs:
          turn.audioStartMs !== null && turn.audioEndMs !== null
            ? Math.max(0, turn.audioEndMs - turn.audioStartMs)
            : null,
        confidence: turn.confidence ? Math.min(1, Math.max(0, turn.confidence.average)) : null,
        lowConfidenceSpans:
          turn.confidence?.lowConfidenceSpans.map(({ start, end, confidence }) => ({
            start,
            end,
            confidence,
          })) ?? null,
      });
    } else if (turn.status === "final" || turn.status === "interrupted") {
      messages.push({
        providerItemId: turn.id,
        role: "teacher",
        content: text.slice(0, 8000),
        sequence,
      });
    }
  });
  return messages;
}

const versionOf = (message: TranscriptMessage) => JSON.stringify(message);

export type TranscriptSyncStatus =
  /** The learner keeps transcripts off: nothing is ever sent. */
  | "disabled"
  | "idle"
  | "saving"
  | "saved"
  /** Retrying after a failure (transient). */
  | "retrying"
  /** Gave up (permanent failure or retries exhausted); the lesson continues. */
  | "error";

export class TranscriptSyncError extends Error {
  readonly permanent: boolean;

  constructor(message: string, permanent: boolean) {
    super(message);
    this.name = "TranscriptSyncError";
    this.permanent = permanent;
  }
}

export interface TranscriptSyncOptions {
  sessionId: string;
  /** From the learner's privacy settings. When false the sync is inert. */
  enabled: boolean;
  post?: (sessionId: string, messages: TranscriptMessage[]) => Promise<TranscriptBatchResult>;
  onStatusChange?: (status: TranscriptSyncStatus) => void;
  debounceMs?: number;
  retryDelaysMs?: readonly number[];
}

export async function postTranscriptBatch(
  sessionId: string,
  messages: TranscriptMessage[],
): Promise<TranscriptBatchResult> {
  let response: Response;
  try {
    response = await fetch(`/api/sessions/${sessionId}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages }),
      keepalive: true,
    });
  } catch {
    throw new TranscriptSyncError("network", false);
  }
  if (response.ok) return (await response.json()) as TranscriptBatchResult;
  // 429 and 5xx are worth retrying; other 4xx will not change.
  const permanent = response.status < 500 && response.status !== 429;
  throw new TranscriptSyncError(`status ${response.status}`, permanent);
}

/**
 * Sends finished turns to the server in small batches: debounced, one request
 * at a time, idempotent (re-sending a turn updates it), bounded retries.
 * Failures never interrupt the lesson.
 */
export class TranscriptSync {
  private readonly options: TranscriptSyncOptions;
  private readonly sent = new Map<string, string>();
  private pending = new Map<string, TranscriptMessage>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: Promise<void> | null = null;
  private failures = 0;
  private stopped = false;
  private currentStatus: TranscriptSyncStatus;

  constructor(options: TranscriptSyncOptions) {
    this.options = options;
    this.currentStatus = options.enabled ? "idle" : "disabled";
  }

  private readonly listeners = new Set<() => void>();

  get status(): TranscriptSyncStatus {
    return this.currentStatus;
  }

  /** For `useSyncExternalStore`. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getStatus = (): TranscriptSyncStatus => this.currentStatus;

  /** Call with the latest transcript; schedules a save for anything new or changed. */
  update(turns: readonly TranscriptTurn[]): void {
    if (!this.isActive) return;
    for (const message of toTranscriptMessages(turns)) {
      if (this.sent.get(message.providerItemId) !== versionOf(message)) {
        this.pending.set(message.providerItemId, message);
      }
    }
    if (this.pending.size > 0) this.schedule(this.options.debounceMs ?? 1500);
  }

  /**
   * Sends everything pending now, waiting through transient retries (e.g.
   * before completing the session). Resolves when done or when it gave up.
   */
  async flush(): Promise<void> {
    this.clearTimer();
    while (this.isActive && (this.pending.size > 0 || this.inFlight)) {
      if (this.inFlight) {
        await this.inFlight;
        continue;
      }
      const outcome = await this.sendNext();
      if (outcome.kind === "stop") return;
      if (outcome.kind === "retry") {
        this.clearTimer();
        await new Promise((resolve) => setTimeout(resolve, outcome.delay));
      }
    }
  }

  /** Stops all activity (unmount). Pending turns are dropped. */
  dispose(): void {
    this.stopped = true;
    this.clearTimer();
  }

  private get isActive(): boolean {
    return this.options.enabled && !this.stopped && this.currentStatus !== "error";
  }

  private schedule(delay: number): void {
    if (this.timer || this.inFlight) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.drain();
    }, delay);
  }

  private async drain(): Promise<void> {
    while (this.isActive && this.pending.size > 0 && !this.inFlight) {
      const outcome = await this.sendNext();
      if (outcome.kind === "retry") this.schedule(outcome.delay);
      if (outcome.kind !== "ok") return;
    }
  }

  private async sendNext(): Promise<
    { kind: "ok" } | { kind: "retry"; delay: number } | { kind: "stop" }
  > {
    const batch = [...this.pending.values()].slice(0, MAX_MESSAGES_PER_BATCH);
    this.setStatus("saving");
    let settle: () => void = () => {};
    this.inFlight = new Promise((resolve) => (settle = resolve));
    try {
      const result = await (this.options.post ?? postTranscriptBatch)(
        this.options.sessionId,
        batch,
      );
      if (this.stopped) return { kind: "stop" };
      this.failures = 0;
      if (!result.storageEnabled) {
        // Turned off meanwhile (e.g. in another tab): stop sending.
        this.pending.clear();
        this.stopped = true;
        this.setStatus("disabled");
        return { kind: "stop" };
      }
      for (const message of batch) {
        const version = versionOf(message);
        this.sent.set(message.providerItemId, version);
        // Keep it pending if it changed while the request was in flight.
        const latest = this.pending.get(message.providerItemId);
        if (latest && versionOf(latest) === version) this.pending.delete(message.providerItemId);
      }
      this.setStatus(this.pending.size > 0 ? "saving" : "saved");
      return { kind: "ok" };
    } catch (error) {
      if (this.stopped) return { kind: "stop" };
      const permanent = error instanceof TranscriptSyncError && error.permanent;
      const delay = (this.options.retryDelaysMs ?? [1000, 3000, 10_000])[this.failures];
      this.failures++;
      if (permanent || delay === undefined) {
        this.setStatus("error");
        return { kind: "stop" };
      }
      this.setStatus("retrying");
      return { kind: "retry", delay };
    } finally {
      this.inFlight = null;
      settle();
    }
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  private setStatus(status: TranscriptSyncStatus): void {
    if (this.currentStatus === status) return;
    this.currentStatus = status;
    this.options.onStatusChange?.(status);
    for (const listener of this.listeners) listener();
  }
}
