import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import type { TranscriptBatchResult, TranscriptMessage } from "@/domain/transcripts";

import { fullConversation } from "../../../tests/fixtures/realtime/conversation";

import { parseServerMessage } from "./events";
import {
  initialTranscriptState,
  transcriptReducer,
  type TranscriptState,
  type TranscriptTurn,
} from "./transcript";
import {
  toTranscriptMessages,
  TranscriptSync,
  TranscriptSyncError,
  type TranscriptSyncStatus,
} from "./transcript-sync";

function replay(events: readonly unknown[]): TranscriptTurn[] {
  return events.reduce<TranscriptState>((state, raw) => {
    const parsed = parseServerMessage(JSON.stringify(raw));
    return parsed.kind === "event" ? transcriptReducer(state, parsed.event) : state;
  }, initialTranscriptState).turns;
}

const turns = replay(fullConversation);

describe("toTranscriptMessages", () => {
  it("keeps finished turns in order with timing and confidence", () => {
    const messages = toTranscriptMessages(turns);
    expect(
      messages.map((message) => [message.providerItemId, message.role, message.sequence]),
    ).toEqual([
      ["item_t1", "teacher", 0],
      ["item_l1", "student", 1],
      ["item_t2", "teacher", 2],
    ]);
    expect(messages[1]).toMatchObject({
      content: "Je suis allé au marché",
      offsetMs: 5200,
      durationMs: 2400,
      lowConfidenceSpans: [{ start: 13, end: 15, confidence: expect.any(Number) }],
    });
    expect(messages[1]?.confidence).toBeGreaterThan(0.5);
    expect(messages[0]).not.toHaveProperty("confidence");
  });

  it("skips turns still in progress and failed or empty ones", () => {
    const messages = toTranscriptMessages([
      { ...turns[1]!, id: "a", status: "transcribing" },
      { ...turns[1]!, id: "b", status: "failed" },
      { ...turns[0]!, id: "c", status: "speaking" },
      { ...turns[0]!, id: "d", text: "   " },
    ]);
    expect(messages).toEqual([]);
  });
});

let post: Mock<
  (sessionId: string, messages: TranscriptMessage[]) => Promise<TranscriptBatchResult>
>;
let statuses: TranscriptSyncStatus[];

function sync(enabled = true) {
  return new TranscriptSync({
    sessionId: "s-1",
    enabled,
    post,
    onStatusChange: (status) => statuses.push(status),
    debounceMs: 100,
    retryDelaysMs: [50, 50],
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  post = vi.fn(async (_sessionId: string, messages: TranscriptMessage[]) => ({
    storageEnabled: true,
    stored: messages.length,
  }));
  statuses = [];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TranscriptSync", () => {
  it("debounces, sends finished turns once and does not resend unchanged ones", async () => {
    const transcript = sync();
    transcript.update(turns);
    transcript.update(turns);
    expect(post).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0]?.[1].map((message) => message.providerItemId)).toEqual([
      "item_t1",
      "item_l1",
      "item_t2",
    ]);

    transcript.update(turns);
    await vi.advanceTimersByTimeAsync(500);
    expect(post).toHaveBeenCalledTimes(1);
    expect(transcript.status).toBe("saved");
  });

  it("re-sends a turn whose text changed (idempotent upsert on the server)", async () => {
    const transcript = sync();
    transcript.update(turns);
    await vi.advanceTimersByTimeAsync(100);
    const changed = turns.map((turn) =>
      turn.id === "item_t2" ? { ...turn, text: `${turn.text} vous avez acheté ?` } : turn,
    );
    transcript.update(changed);
    await vi.advanceTimersByTimeAsync(100);
    expect(post).toHaveBeenCalledTimes(2);
    expect(post.mock.calls[1]?.[1].map((message) => message.providerItemId)).toEqual(["item_t2"]);
  });

  it("never sends anything when transcript storage is off", async () => {
    const transcript = sync(false);
    transcript.update(turns);
    await transcript.flush();
    await vi.advanceTimersByTimeAsync(1000);
    expect(post).not.toHaveBeenCalled();
    expect(transcript.status).toBe("disabled");
  });

  it("stops when the server reports storage was turned off", async () => {
    post.mockResolvedValue({ storageEnabled: false, stored: 0 });
    const transcript = sync();
    transcript.update(turns);
    await transcript.flush();
    expect(transcript.status).toBe("disabled");
    transcript.update(turns.map((turn) => ({ ...turn, text: `${turn.text}!` })));
    await vi.advanceTimersByTimeAsync(1000);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("retries transient failures, then succeeds", async () => {
    post
      .mockRejectedValueOnce(new TranscriptSyncError("status 503", false))
      .mockResolvedValue({ storageEnabled: true, stored: 3 });
    const transcript = sync();
    transcript.update(turns);
    await vi.advanceTimersByTimeAsync(100);
    expect(transcript.status).toBe("retrying");
    await vi.advanceTimersByTimeAsync(50);
    expect(post).toHaveBeenCalledTimes(2);
    expect(statuses).toEqual(["saving", "retrying", "saving", "saved"]);
  });

  it("gives up on permanent failures without interrupting anything", async () => {
    post.mockRejectedValue(new TranscriptSyncError("status 409", true));
    const transcript = sync();
    transcript.update(turns);
    await transcript.flush();
    expect(transcript.status).toBe("error");
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("flush() waits through retries and reports when retries are exhausted", async () => {
    post.mockRejectedValue(new TranscriptSyncError("network", false));
    const transcript = sync();
    transcript.update(turns);
    const flushed = transcript.flush();
    await vi.advanceTimersByTimeAsync(200);
    await flushed;
    expect(post).toHaveBeenCalledTimes(3);
    expect(transcript.status).toBe("error");
  });

  it("flush() sends immediately and resolves when saved", async () => {
    const transcript = sync();
    transcript.update(turns);
    await transcript.flush();
    expect(post).toHaveBeenCalledTimes(1);
    expect(transcript.status).toBe("saved");
  });

  it("dispose() cancels pending work", async () => {
    const transcript = sync();
    transcript.update(turns);
    transcript.dispose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(post).not.toHaveBeenCalled();
  });

  it("sends at most 50 messages per request", async () => {
    const many: TranscriptTurn[] = Array.from({ length: 120 }, (_, index) => ({
      ...turns[0]!,
      id: `item_${index}`,
    }));
    const transcript = sync();
    transcript.update(many);
    await transcript.flush();
    expect(post.mock.calls.map((call) => call[1].length)).toEqual([50, 50, 20]);
  });
});
