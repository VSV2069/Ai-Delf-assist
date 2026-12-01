import type { LiveClientMessage, LiveServerMessage } from "@google/genai";
import { describe, expect, it } from "vitest";

import {
  audioMessage,
  audioStreamEndMessage,
  CLASSROOM_NOTE_PREFIX,
  clientContentMessage,
  durationToMs,
  GeminiEventTranslator,
  geminiLiveUrl,
  LATE_TRANSCRIPT_GRACE_MS,
  modelResourceName,
  parseGeminiMessage,
  sampleRateOf,
  setupMessage,
  type GeminiServerMessage,
} from "./gemini-protocol";
import type { RealtimeEvent } from "./events";
import { initialTranscriptState, transcriptReducer, type TranscriptState } from "./transcript";

/**
 * Synthetic Gemini Live server messages (not recorded from the service),
 * typed with the official SDK so a renamed field fails `npm run typecheck`.
 */
type SdkMessage = Omit<LiveServerMessage, "text" | "data">;
const audio = (data = "AAAA"): SdkMessage => ({
  serverContent: {
    modelTurn: { parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data } }] },
  },
});
const said = (text: string): SdkMessage => ({ serverContent: { outputTranscription: { text } } });
const heard = (text: string, finished?: boolean): SdkMessage => ({
  serverContent: { inputTranscription: { text, ...(finished ? { finished } : {}) } },
});
const turnComplete: SdkMessage = { serverContent: { turnComplete: true } };
const interrupted: SdkMessage = { serverContent: { interrupted: true } };

function parse(message: SdkMessage): GeminiServerMessage {
  const parsed = parseGeminiMessage(JSON.stringify(message));
  if (!parsed) throw new Error("fixture did not parse");
  return parsed;
}

/** Feeds messages through the translator and the classroom's transcript reducer. */
function run(
  translator: GeminiEventTranslator,
  steps: (SdkMessage | { at: number } | "tick")[],
): { events: RealtimeEvent[]; state: TranscriptState; audioChunks: number; cleared: number } {
  let now = 0;
  let state = initialTranscriptState;
  const events: RealtimeEvent[] = [];
  let audioChunks = 0;
  let cleared = 0;
  for (const step of steps) {
    if (step === "tick" || "at" in step) {
      if (step !== "tick") now = step.at;
      const out = translator.tick(now);
      events.push(...out.events);
      continue;
    }
    now += 100;
    const out = translator.translate(parse(step), now);
    events.push(...out.events);
    audioChunks += out.audio.length;
    if (out.clearPlayback) cleared += 1;
  }
  for (const event of events) state = transcriptReducer(state, event);
  return { events, state, audioChunks, cleared };
}

describe("Gemini Live client messages", () => {
  it("match the official SDK's client message type", () => {
    const messages: LiveClientMessage[] = [
      setupMessage("gemini-3.8-live"),
      setupMessage("gemini-3.8-live", "handle-1"),
      audioMessage("AAAA"),
      audioStreamEndMessage(),
      clientContentMessage([{ role: "user", parts: [{ text: "hi" }] }]),
    ];
    expect(messages).toHaveLength(5);
  });

  it("sends only the model and session resumption in the browser's setup", () => {
    expect(setupMessage("gemini-3.8-live")).toEqual({
      setup: { model: "models/gemini-3.8-live", sessionResumption: {} },
    });
    expect(setupMessage("models/gemini-3.8-live", "h")).toEqual({
      setup: { model: "models/gemini-3.8-live", sessionResumption: { handle: "h" } },
    });
    expect(modelResourceName("x")).toBe("models/x");
  });

  it("sends 16 kHz PCM audio", () => {
    expect(audioMessage("QQ==")).toEqual({
      realtimeInput: { audio: { data: "QQ==", mimeType: "audio/pcm;rate=16000" } },
    });
  });

  it("builds the constrained WebSocket URL with the token as access_token", () => {
    expect(geminiLiveUrl("auth_tokens/abc-123")).toBe(
      "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=auth_tokens/abc-123",
    );
    expect(geminiLiveUrl("auth_tokens/a&b")).toContain("access_token=auth_tokens/a%26b");
  });
});

describe("parseGeminiMessage", () => {
  it("parses text and binary JSON frames", () => {
    const json = JSON.stringify({ setupComplete: {} });
    expect(parseGeminiMessage(json)).toEqual({ setupComplete: {} });
    expect(parseGeminiMessage(new TextEncoder().encode(json).buffer)).toEqual({
      setupComplete: {},
    });
  });

  it("rejects malformed frames without throwing", () => {
    expect(parseGeminiMessage("not json")).toBeNull();
    expect(parseGeminiMessage(42)).toBeNull();
    expect(
      parseGeminiMessage(JSON.stringify({ serverContent: { turnComplete: "yes" } })),
    ).toBeNull();
  });

  it("reads durations and sample rates", () => {
    expect(durationToMs("1.5s")).toBe(1500);
    expect(durationToMs("10s")).toBe(10_000);
    expect(durationToMs("soon")).toBeNull();
    expect(sampleRateOf("audio/pcm;rate=16000")).toBe(16_000);
    expect(sampleRateOf("audio/pcm")).toBe(24_000);
  });
});

describe("GeminiEventTranslator", () => {
  it("announces the session once set up", () => {
    const { events } = run(new GeminiEventTranslator(), [{ setupComplete: {} }]);
    expect(events).toEqual([{ type: "session.created" }]);
  });

  it("turns the greeting into a final teacher turn with audio", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    const { state, audioChunks, events } = run(translator, [
      audio(),
      said("Bonjour ! "),
      {
        serverContent: {
          ...audio().serverContent,
          outputTranscription: { text: "Comment ça va ?" },
        },
      },
      turnComplete,
    ]);
    expect(audioChunks).toBe(2);
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0]).toMatchObject({
      role: "teacher",
      text: "Bonjour ! Comment ça va ?",
      status: "final",
    });
    expect(events.filter((event) => event.type === "response.done")).toEqual([
      { type: "response.done", response: { id: expect.any(String), status: "completed" } },
    ]);
  });

  it("records the learner's words with unknown confidence (never used for mistakes)", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    const { state } = run(translator, [
      audio(),
      said("Bonjour !"),
      turnComplete,
      heard("Je suis allé "),
      heard("au marché."),
      audio(),
      said("Très bien."),
      turnComplete,
    ]);
    expect(state.turns.map((turn) => [turn.role, turn.text, turn.status])).toEqual([
      ["teacher", "Bonjour !", "final"],
      ["learner", "Je suis allé au marché.", "final"],
      ["teacher", "Très bien.", "final"],
    ]);
    expect(state.turns[1]?.confidence).toBeNull();
    expect(state.learnerSpeaking).toBe(false);
  });

  it("completes a learner turn as soon as Gemini marks the transcript finished", () => {
    const { state } = run(new GeminiEventTranslator(), [heard("Oui", true)]);
    expect(state.turns).toEqual([
      expect.objectContaining({ role: "learner", text: "Oui", status: "final" }),
    ]);
  });

  it("uses voice-activity signals for the learner's speaking state", () => {
    const { events } = run(new GeminiEventTranslator(), [
      { voiceActivity: { voiceActivityType: "ACTIVITY_START" as never } },
      heard("Alors"),
      { voiceActivity: { voiceActivityType: "ACTIVITY_END" as never } },
    ]);
    expect(events.map((event) => event.type)).toEqual([
      "input_audio_buffer.speech_started",
      "conversation.item.input_audio_transcription.delta",
      "input_audio_buffer.speech_stopped",
    ]);
  });

  it("handles barge-in: playback cleared, reply interrupted, the new learner turn stays open", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    const result = run(translator, [
      audio(),
      said("Alors, racontez-moi votre week-end, "),
      heard("Attendez"),
      interrupted,
      turnComplete,
    ]);
    expect(result.cleared).toBe(1);
    expect(result.state.turns.map((turn) => [turn.role, turn.status])).toEqual([
      ["teacher", "interrupted"],
      ["learner", "speaking"],
    ]);
    expect(result.events).toContainEqual({
      type: "response.done",
      response: { id: expect.any(String), status: "cancelled" },
    });
  });

  it("keeps a late learner transcript before the reply it triggered", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    const { state } = run(translator, [
      audio(),
      said("Bonjour !"),
      turnComplete,
      // The model answers before the learner's transcript arrives.
      audio(),
      said("D’accord."),
      turnComplete,
      heard("Je voudrais un café."),
    ]);
    expect(state.turns.map((turn) => [turn.role, turn.text, turn.status])).toEqual([
      ["teacher", "Bonjour !", "final"],
      ["learner", "Je voudrais un café.", "final"],
      ["teacher", "D’accord.", "final"],
    ]);
  });

  it("marks a turn as not transcribed when no transcript ever arrives", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    const { state } = run(translator, [
      audio(),
      turnComplete,
      audio(),
      said("Pardon ?"),
      turnComplete,
      { at: 10_000 + LATE_TRANSCRIPT_GRACE_MS },
    ]);
    expect(state.turns.map((turn) => [turn.role, turn.status])).toEqual([
      ["learner", "failed"],
      ["teacher", "final"],
    ]);
  });

  it("drops the rest of a reply after a manual interrupt", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    translator.translate(parse(audio()), 100);
    const cancelled = translator.cancelActive();
    expect(cancelled.clearPlayback).toBe(true);
    expect(cancelled.events).toEqual([
      { type: "output_audio_buffer.cleared", response_id: expect.any(String) },
    ]);
    expect(translator.translate(parse(audio()), 200).audio).toEqual([]);
    expect(translator.translate(parse(turnComplete), 300).events).toContainEqual({
      type: "response.done",
      response: { id: expect.any(String), status: "cancelled" },
    });
  });

  it("ignores thoughts and non-audio data", () => {
    const translator = new GeminiEventTranslator();
    const out = translator.translate(
      parse({
        serverContent: {
          modelTurn: {
            parts: [
              { text: "planning…", thought: true },
              { inlineData: { mimeType: "image/png", data: "AAAA" } },
            ],
          },
        },
      }),
      0,
    );
    expect(out).toEqual({ events: [], audio: [], clearPlayback: false });
  });

  it("settles open turns when the connection is reset", () => {
    const translator = new GeminiEventTranslator();
    translator.expectNoteResponse();
    translator.translate(parse(said("Bonjour")), 0);
    translator.translate(parse(heard("Salut")), 50);
    const out = translator.reset(100);
    expect(out.clearPlayback).toBe(true);
    expect(out.events.map((event) => event.type)).toEqual([
      "output_audio_buffer.cleared",
      "response.output_audio_transcript.done",
      "response.done",
      "input_audio_buffer.speech_stopped",
      "conversation.item.input_audio_transcription.completed",
    ]);
    expect(translator.activeResponseId).toBeNull();
  });

  it("labels steering notes", () => {
    expect(CLASSROOM_NOTE_PREFIX).toBe("[Classroom note]");
  });
});
