import type {
  ConversationItemCreateEvent,
  ConversationItem,
  OutputAudioBufferClearEvent,
  RealtimeClientEvent,
  ResponseCancelEvent,
  ResponseCreateEvent,
  SessionUpdateEvent,
} from "openai/resources/realtime/realtime";

export type { RealtimeClientEvent };

/**
 * Asks the teacher to speak now (e.g. the opening greeting). No
 * `response.instructions`: that field replaces the session's system
 * instructions for the response, which would drop the teacher's level rules.
 */
export function createResponse(): ResponseCreateEvent {
  return { type: "response.create" };
}

/**
 * An out-of-band, text-only response (`conversation: "none"`): the model
 * answers from the conversation so far (including the learner's audio) without
 * speaking and without adding anything to the conversation. Its own
 * `instructions` are safe here — this is not the teacher's turn, so the
 * session instructions stay untouched for every spoken reply. `metadata.purpose`
 * lets the controller route its events away from the transcript.
 */
export function outOfBandTextResponse(
  purpose: string,
  instructions: string,
  maxOutputTokens = 600,
): ResponseCreateEvent {
  return {
    type: "response.create",
    response: {
      conversation: "none",
      output_modalities: ["text"],
      metadata: { purpose },
      instructions,
      max_output_tokens: maxOutputTokens,
    },
  };
}

/**
 * A one-off steering note for the teacher (repeat, slow down, explain, pause
 * help, wrap up — composed by `controlInstruction()` on the server side of
 * the engine). Sent as a system item so the session instructions stay intact.
 */
export function steeringNote(text: string): ConversationItemCreateEvent {
  return {
    type: "conversation.item.create",
    item: { type: "message", role: "system", content: [{ type: "input_text", text }] },
  };
}

/**
 * Stops the teacher mid-sentence: cancel the response and drop the audio
 * still buffered for playback (`output_audio_buffer.clear` is WebRTC-only).
 */
export function interruptTeacher(
  responseId?: string,
): [ResponseCancelEvent, OutputAudioBufferClearEvent] {
  return [
    responseId ? { type: "response.cancel", response_id: responseId } : { type: "response.cancel" },
    { type: "output_audio_buffer.clear" },
  ];
}

/**
 * After a reconnect the provider session is new and empty. Replaying the last
 * few final turns as text items restores the conversation context.
 */
export function restoreHistory(
  turns: readonly { role: "learner" | "teacher"; text: string }[],
  limit = 8,
): ConversationItemCreateEvent[] {
  return turns.slice(-limit).map((turn): ConversationItemCreateEvent => {
    const item: ConversationItem =
      turn.role === "learner"
        ? { type: "message", role: "user", content: [{ type: "input_text", text: turn.text }] }
        : {
            type: "message",
            role: "assistant",
            content: [{ type: "output_text", text: turn.text }],
          };
    return { type: "conversation.item.create", item };
  });
}

export const RECONNECTED_NOTE =
  "The audio connection was briefly lost and has been restored. In one short sentence, welcome the learner back, then continue the conversation where it stopped.";

/** Changes the teacher's speaking speed for the rest of the session ("Slow down"). */
export function updateSpeechSpeed(speed: number): SessionUpdateEvent {
  return { type: "session.update", session: { type: "realtime", audio: { output: { speed } } } };
}
