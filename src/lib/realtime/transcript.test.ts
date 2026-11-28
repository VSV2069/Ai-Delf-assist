import { describe, expect, it } from "vitest";

import {
  fullConversation,
  greetingEvents,
  interruptedReplyEvents,
  learnerTurnEvents,
} from "../../../tests/fixtures/realtime/conversation";

import { parseServerMessage, type RealtimeEvent } from "./events";
import {
  initialTranscriptState,
  learnerUtterances,
  transcriptReducer,
  type TranscriptState,
} from "./transcript";

/** Runs fixtures through the real parser, as the data channel would. */
function replay(events: readonly unknown[], state: TranscriptState = initialTranscriptState) {
  return events.reduce<TranscriptState>((current, raw) => {
    const parsed = parseServerMessage(JSON.stringify(raw));
    if (parsed.kind !== "event") throw new Error(`fixture did not parse: ${JSON.stringify(raw)}`);
    return transcriptReducer(current, parsed.event);
  }, state);
}

describe("transcriptReducer", () => {
  it("streams the teacher's greeting into one final turn", () => {
    const state = replay(greetingEvents);
    expect(state.turns).toEqual([
      expect.objectContaining({
        id: "item_t1",
        role: "teacher",
        text: "Bonjour Marie ! Qu’avez-vous fait ce week-end ?",
        status: "final",
        responseId: "resp_1",
      }),
    ]);
    expect(state.teacherSpeaking).toBe(false);
    expect(state.activeResponseId).toBeNull();
  });

  it("tracks the teacher speaking while audio plays", () => {
    const state = replay(greetingEvents.slice(0, 4));
    expect(state.teacherSpeaking).toBe(true);
    expect(state.activeResponseId).toBe("resp_1");
    expect(state.turns[0]).toMatchObject({ status: "speaking", text: "Bonjour Marie ! " });
  });

  it("builds the learner turn with timing and ASR confidence", () => {
    const midway = replay([...greetingEvents, ...learnerTurnEvents.slice(0, 2)]);
    expect(midway.turns[1]).toMatchObject({ role: "learner", status: "transcribing" });

    const state = replay([...greetingEvents, ...learnerTurnEvents]);
    const learner = state.turns[1]!;
    expect(learner).toMatchObject({
      id: "item_l1",
      role: "learner",
      text: "Je suis allé au marché",
      status: "final",
      audioStartMs: 5200,
      audioEndMs: 7600,
    });
    expect(learner.confidence?.lowConfidenceSpans.map((span) => span.text)).toEqual(["au"]);
    expect(state.pendingLogprobs).toEqual({});
    expect(state.learnerSpeaking).toBe(false);
  });

  it("falls back to streamed logprobs when the completed event has none", () => {
    const withoutFinalLogprobs = learnerTurnEvents.map((event) =>
      event.type === "conversation.item.input_audio_transcription.completed"
        ? { ...event, logprobs: null }
        : event,
    );
    const state = replay(withoutFinalLogprobs);
    expect(state.turns[0]?.confidence?.lowConfidenceSpans.map((span) => span.text)).toEqual(["au"]);
  });

  it("marks the teacher as interrupted on barge-in and keeps turn order", () => {
    const state = replay(fullConversation);
    expect(state.turns.map((turn) => [turn.id, turn.role, turn.status])).toEqual([
      ["item_t1", "teacher", "final"],
      ["item_l1", "learner", "final"],
      ["item_t2", "teacher", "interrupted"],
      ["item_l2", "learner", "speaking"],
    ]);
    expect(state.teacherSpeaking).toBe(false);
    expect(state.learnerSpeaking).toBe(true);
  });

  it("keeps an interrupted turn interrupted when its transcript completes", () => {
    const done: RealtimeEvent = {
      type: "response.output_audio_transcript.done",
      response_id: "resp_2",
      item_id: "item_t2",
      transcript: "Très bien ! Vous êtes allée au marché. Qu’est-ce que vous avez acheté ?",
    };
    const state = transcriptReducer(replay(fullConversation), done);
    expect(state.turns[2]?.status).toBe("interrupted");
  });

  it("records failed transcriptions without inventing text", () => {
    const state = replay([
      learnerTurnEvents[0],
      learnerTurnEvents[1],
      {
        type: "conversation.item.input_audio_transcription.failed",
        event_id: "e",
        item_id: "item_l1",
        content_index: 0,
        error: { code: "audio_unintelligible", message: "x" },
      },
    ]);
    expect(state.turns[0]).toMatchObject({ status: "failed", text: "" });
    expect(learnerUtterances(state)).toEqual([]);
  });

  it("creates a turn when the start event was missed", () => {
    const state = replay(learnerTurnEvents.slice(3));
    expect(state.turns).toHaveLength(1);
    expect(state.turns[0]).toMatchObject({ role: "learner", status: "final" });
  });

  it("returns only final learner utterances", () => {
    const state = replay(fullConversation);
    expect(learnerUtterances(state).map((turn) => turn.text)).toEqual(["Je suis allé au marché"]);
  });

  it("does not mutate the previous state", () => {
    const before = replay(greetingEvents);
    const snapshot = structuredClone(before);
    replay(interruptedReplyEvents, before);
    expect(before).toEqual(snapshot);
  });
});
