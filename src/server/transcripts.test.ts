import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TranscriptBatch } from "@/domain/transcripts";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
let storeTranscripts = true;
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({ store_transcripts: storeTranscripts })),
}));

const { saveTranscriptBatch } = await import("./transcripts");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const CONVERSATION_ID = "0b1c2d3e-0000-4000-8000-000000000001";
const sessionRow = (status: string) => ({
  id: SESSION_ID,
  kind: "practice",
  mode: "friendly",
  level: "B1",
  status,
  material_id: null,
  topic: null,
  started_at: "2026-11-28T10:00:00.000Z",
  ended_at: null,
  duration_seconds: null,
});
const allowed = {
  data: [{ allowed: true, remaining: 10, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};
const batch: TranscriptBatch = {
  messages: [
    { providerItemId: "item_t1", role: "teacher", content: "Bonjour !", sequence: 0 },
    {
      providerItemId: "item_l1",
      role: "student",
      content: "Je suis allé au marché",
      sequence: 1,
      offsetMs: 5200,
      durationMs: 2400,
      confidence: 0.83,
      lowConfidenceSpans: [{ start: 13, end: 15, confidence: 0.2 }],
    },
  ],
};

beforeEach(() => {
  fake = createFakeSupabase();
  storeTranscripts = true;
});

describe("saveTranscriptBatch", () => {
  it("upserts messages into the session's conversation, keyed by provider item id", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("active"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    fake.rpcResult("ensure_conversation", { data: CONVERSATION_ID, error: null });

    await expect(saveTranscriptBatch(user, SESSION_ID, batch)).resolves.toEqual({
      storageEnabled: true,
      stored: 2,
    });
    expect(fake.client.rpc).toHaveBeenCalledWith("ensure_conversation", {
      p_session_id: SESSION_ID,
    });
    const upsert = fake.calls.find((call) => call.op === "upsert");
    expect(upsert?.table).toBe("conversation_messages");
    expect(upsert?.options).toEqual({ onConflict: "conversation_id,provider_item_id" });
    expect(upsert?.payload).toEqual([
      expect.objectContaining({
        conversation_id: CONVERSATION_ID,
        user_id: "user-1",
        role: "teacher",
        provider_item_id: "item_t1",
        transcription_confidence: null,
        low_confidence_spans: null,
      }),
      expect.objectContaining({
        role: "student",
        offset_ms: 5200,
        duration_ms: 2400,
        transcription_confidence: 0.83,
        low_confidence_spans: [{ start: 13, end: 15, confidence: 0.2 }],
      }),
    ]);
  });

  it("writes nothing (and calls nothing) when transcript storage is off", async () => {
    storeTranscripts = false;
    fake.queue("learning_sessions", "select", { data: sessionRow("active"), error: null });
    await expect(saveTranscriptBatch(user, SESSION_ID, batch)).resolves.toEqual({
      storageEnabled: false,
      stored: 0,
    });
    expect(fake.client.rpc).not.toHaveBeenCalled();
    expect(fake.calls.some((call) => call.op === "upsert")).toBe(false);
  });

  it("keeps only the last version of an item repeated in one batch", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("completed"), error: null });
    fake.rpcResult("consume_rate_limit", allowed);
    fake.rpcResult("ensure_conversation", { data: CONVERSATION_ID, error: null });
    await saveTranscriptBatch(user, SESSION_ID, {
      messages: [
        { providerItemId: "item_t1", role: "teacher", content: "Bonjour", sequence: 0 },
        { providerItemId: "item_t1", role: "teacher", content: "Bonjour Marie !", sequence: 0 },
      ],
    });
    const upsert = fake.calls.find((call) => call.op === "upsert");
    expect(upsert?.payload).toEqual([expect.objectContaining({ content: "Bonjour Marie !" })]);
  });

  it.each(["created", "abandoned", "failed"])("refuses %s sessions", async (status) => {
    fake.queue("learning_sessions", "select", { data: sessionRow(status), error: null });
    await expect(saveTranscriptBatch(user, SESSION_ID, batch)).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });

  it("returns 404 for sessions that are not the learner's", async () => {
    fake.queue("learning_sessions", "select", { data: null, error: null });
    await expect(saveTranscriptBatch(user, SESSION_ID, batch)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("is rate-limited", async () => {
    fake.queue("learning_sessions", "select", { data: sessionRow("active"), error: null });
    fake.rpcResult("consume_rate_limit", {
      data: [{ allowed: false, remaining: 0, reset_at: new Date(Date.now() + 1000).toISOString() }],
      error: null,
    });
    await expect(saveTranscriptBatch(user, SESSION_ID, batch)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });
});
