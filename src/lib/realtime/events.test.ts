import type { RealtimeServerEvent } from "openai/resources/realtime/realtime";
import { describe, expect, it } from "vitest";

import {
  errorEvent,
  fullConversation,
  ignoredEvents,
} from "../../../tests/fixtures/realtime/conversation";

import { parseServerMessage, type RealtimeEvent, type RealtimeEventType } from "./events";

// Compile-time contract: every SDK event of a handled type must satisfy our
// schema's type. If OpenAI renames or retypes a field we rely on, this fails
// `npm run typecheck`.
type SdkEvent<T extends RealtimeEventType> = Extract<RealtimeServerEvent, { type: T }>;
type OurEvent<T extends RealtimeEventType> = Extract<RealtimeEvent, { type: T }>;
type Compatible = { [T in RealtimeEventType]: SdkEvent<T> extends OurEvent<T> ? true : false };
type AllCompatible = Compatible[RealtimeEventType] extends true ? true : false;
const sdkCompatible: AllCompatible = true;

describe("parseServerMessage", () => {
  it("is type-compatible with the official SDK events", () => {
    expect(sdkCompatible).toBe(true);
  });

  it("accepts every SDK-typed fixture event", () => {
    for (const event of fullConversation) {
      const parsed = parseServerMessage(JSON.stringify(event));
      expect(parsed.kind, event.type).toBe("event");
    }
    expect(parseServerMessage(JSON.stringify(errorEvent))).toMatchObject({
      kind: "event",
      event: { type: "error", error: { code: "invalid_value" } },
    });
  });

  it("ignores valid events the classroom does not use", () => {
    for (const event of ignoredEvents) {
      expect(parseServerMessage(JSON.stringify(event))).toEqual({
        kind: "ignored",
        type: event.type,
      });
    }
  });

  it("rejects malformed messages without throwing", () => {
    expect(parseServerMessage("not json")).toEqual({ kind: "invalid" });
    expect(parseServerMessage(new ArrayBuffer(4))).toEqual({ kind: "invalid" });
    expect(parseServerMessage(JSON.stringify({ no: "type" }))).toEqual({ kind: "invalid" });
    expect(parseServerMessage("null")).toEqual({ kind: "invalid" });
    expect(
      parseServerMessage(
        JSON.stringify({ type: "response.output_audio_transcript.delta", delta: 42 }),
      ),
    ).toEqual({ kind: "invalid" });
  });

  it("strips fields it does not know", () => {
    const parsed = parseServerMessage(
      JSON.stringify({ type: "output_audio_buffer.started", response_id: "r", extra: "x" }),
    );
    expect(parsed).toEqual({
      kind: "event",
      event: { type: "output_audio_buffer.started", response_id: "r" },
    });
  });
});
