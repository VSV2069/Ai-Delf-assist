import type { RealtimeEvent, TokenLogprob } from "./events";
import { analyzeTranscriptConfidence, type TranscriptConfidence } from "./logprobs";

export type TurnRole = "learner" | "teacher";

/**
 * - speaking: audio in progress (learner talking / teacher text streaming)
 * - transcribing: learner stopped; transcript not final yet
 * - final: complete
 * - interrupted: teacher was cut off — the text may include words that were never played
 * - failed: the learner's audio could not be transcribed
 */
export type TurnStatus = "speaking" | "transcribing" | "final" | "interrupted" | "failed";

export interface TranscriptTurn {
  /** Provider conversation item id. */
  id: string;
  role: TurnRole;
  text: string;
  status: TurnStatus;
  responseId: string | null;
  audioStartMs: number | null;
  audioEndMs: number | null;
  /** Learner turns only; null = unknown (no logprobs received). */
  confidence: TranscriptConfidence | null;
}

export interface TranscriptState {
  turns: TranscriptTurn[];
  learnerSpeaking: boolean;
  teacherSpeaking: boolean;
  /** Response whose audio is playing or being generated (for manual interrupts). */
  activeResponseId: string | null;
  /** Logprobs streamed with deltas, used if the completed event has none. */
  pendingLogprobs: Record<string, TokenLogprob[]>;
}

export const initialTranscriptState: TranscriptState = {
  turns: [],
  learnerSpeaking: false,
  teacherSpeaking: false,
  activeResponseId: null,
  pendingLogprobs: {},
};

function newTurn(
  id: string,
  role: TurnRole,
  overrides: Partial<TranscriptTurn> = {},
): TranscriptTurn {
  return {
    id,
    role,
    text: "",
    status: "speaking",
    responseId: null,
    audioStartMs: null,
    audioEndMs: null,
    confidence: null,
    ...overrides,
  };
}

/** Updates the turn with `id`, creating it (appended) if the start event was missed. */
function upsert(
  turns: TranscriptTurn[],
  id: string,
  role: TurnRole,
  update: (turn: TranscriptTurn) => TranscriptTurn,
): TranscriptTurn[] {
  const index = turns.findIndex((turn) => turn.id === id);
  if (index === -1) return [...turns, update(newTurn(id, role))];
  return turns.map((turn, position) => (position === index ? update(turn) : turn));
}

function markInterrupted(turns: TranscriptTurn[], match: (turn: TranscriptTurn) => boolean) {
  return turns.map((turn) =>
    turn.role === "teacher" && match(turn) ? { ...turn, status: "interrupted" as const } : turn,
  );
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) return record;
  const copy = { ...record };
  delete copy[key];
  return copy;
}

/** Pure reducer from validated realtime events to the visible transcript. */
export function transcriptReducer(state: TranscriptState, event: RealtimeEvent): TranscriptState {
  switch (event.type) {
    case "input_audio_buffer.speech_started":
      return {
        ...state,
        learnerSpeaking: true,
        turns: upsert(state.turns, event.item_id, "learner", (turn) => ({
          ...turn,
          audioStartMs: event.audio_start_ms,
        })),
      };

    case "input_audio_buffer.speech_stopped":
      return {
        ...state,
        learnerSpeaking: false,
        turns: upsert(state.turns, event.item_id, "learner", (turn) => ({
          ...turn,
          status: turn.status === "speaking" ? "transcribing" : turn.status,
          audioEndMs: event.audio_end_ms,
        })),
      };

    case "conversation.item.input_audio_transcription.delta": {
      const logprobs = event.logprobs ?? [];
      return {
        ...state,
        pendingLogprobs:
          logprobs.length > 0
            ? {
                ...state.pendingLogprobs,
                [event.item_id]: [...(state.pendingLogprobs[event.item_id] ?? []), ...logprobs],
              }
            : state.pendingLogprobs,
        turns: upsert(state.turns, event.item_id, "learner", (turn) =>
          turn.status === "final" ? turn : { ...turn, text: turn.text + (event.delta ?? "") },
        ),
      };
    }

    case "conversation.item.input_audio_transcription.completed": {
      const transcript = event.transcript.trim();
      const tokens = event.logprobs?.length ? event.logprobs : state.pendingLogprobs[event.item_id];
      return {
        ...state,
        pendingLogprobs: withoutKey(state.pendingLogprobs, event.item_id),
        turns: upsert(state.turns, event.item_id, "learner", (turn) => ({
          ...turn,
          text: transcript,
          status: "final",
          confidence: analyzeTranscriptConfidence(transcript, tokens),
        })),
      };
    }

    case "conversation.item.input_audio_transcription.failed":
      return {
        ...state,
        pendingLogprobs: withoutKey(state.pendingLogprobs, event.item_id),
        turns: upsert(state.turns, event.item_id, "learner", (turn) => ({
          ...turn,
          status: "failed",
        })),
      };

    case "response.created":
      return { ...state, activeResponseId: event.response.id ?? state.activeResponseId };

    case "response.output_audio_transcript.delta":
      return {
        ...state,
        turns: upsert(state.turns, event.item_id, "teacher", (turn) => ({
          ...turn,
          responseId: event.response_id,
          text: turn.status === "speaking" ? turn.text + event.delta : turn.text,
        })),
      };

    case "response.output_audio_transcript.done":
      return {
        ...state,
        turns: upsert(state.turns, event.item_id, "teacher", (turn) => ({
          ...turn,
          responseId: event.response_id,
          text: event.transcript,
          status: turn.status === "interrupted" ? "interrupted" : "final",
        })),
      };

    case "output_audio_buffer.started":
      return { ...state, teacherSpeaking: true, activeResponseId: event.response_id };

    case "output_audio_buffer.stopped":
      return {
        ...state,
        teacherSpeaking: false,
        activeResponseId:
          state.activeResponseId === event.response_id ? null : state.activeResponseId,
      };

    case "output_audio_buffer.cleared":
      return {
        ...state,
        teacherSpeaking: false,
        activeResponseId:
          state.activeResponseId === event.response_id ? null : state.activeResponseId,
        turns: markInterrupted(state.turns, (turn) => turn.responseId === event.response_id),
      };

    case "conversation.item.truncated":
      return { ...state, turns: markInterrupted(state.turns, (turn) => turn.id === event.item_id) };

    case "response.done": {
      // "cancelled" = barge-in or manual interrupt; the reply was not fully delivered.
      const { id, status } = event.response;
      return {
        ...state,
        activeResponseId:
          state.activeResponseId === id && !state.teacherSpeaking ? null : state.activeResponseId,
        turns:
          status === "cancelled" && id
            ? markInterrupted(state.turns, (turn) => turn.responseId === id)
            : state.turns,
      };
    }

    case "session.created":
    case "session.updated":
    case "input_audio_buffer.committed":
    case "error":
      return state;
  }
}

/** Final learner turns only, as plain text (for the session report). */
export function learnerUtterances(state: TranscriptState): TranscriptTurn[] {
  return state.turns.filter(
    (turn) => turn.role === "learner" && turn.status === "final" && turn.text,
  );
}
