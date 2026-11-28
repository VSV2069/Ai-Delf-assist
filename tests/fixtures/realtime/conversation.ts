import type { RealtimeServerEvent } from "openai/resources/realtime/realtime";

/**
 * SYNTHETIC realtime events for tests — not recorded from the live API.
 * `satisfies RealtimeServerEvent[]` checks every event against the official
 * SDK types, so a provider shape change breaks the build, not production.
 *
 * Story: the teacher greets; the learner answers (one word misheard,
 * "é" split across tokens); the teacher replies and is interrupted when the
 * learner starts speaking again.
 */
const usage = { type: "duration", seconds: 2.4 } as const;

export const greetingEvents = [
  { type: "session.created", event_id: "evt_1", session: { type: "realtime" } },
  {
    type: "response.created",
    event_id: "evt_2",
    response: { id: "resp_1", status: "in_progress" },
  },
  { type: "output_audio_buffer.started", event_id: "evt_3", response_id: "resp_1" },
  {
    type: "response.output_audio_transcript.delta",
    event_id: "evt_4",
    response_id: "resp_1",
    item_id: "item_t1",
    output_index: 0,
    content_index: 0,
    delta: "Bonjour Marie ! ",
  },
  {
    type: "response.output_audio_transcript.delta",
    event_id: "evt_5",
    response_id: "resp_1",
    item_id: "item_t1",
    output_index: 0,
    content_index: 0,
    delta: "Qu’avez-vous fait ce week-end ?",
  },
  {
    type: "response.output_audio_transcript.done",
    event_id: "evt_6",
    response_id: "resp_1",
    item_id: "item_t1",
    output_index: 0,
    content_index: 0,
    transcript: "Bonjour Marie ! Qu’avez-vous fait ce week-end ?",
  },
  { type: "response.done", event_id: "evt_7", response: { id: "resp_1", status: "completed" } },
  { type: "output_audio_buffer.stopped", event_id: "evt_8", response_id: "resp_1" },
] satisfies RealtimeServerEvent[];

/** "Je suis allé au marché" — " au" heard with low confidence (p ≈ 0.2). */
export const learnerLogprobs = [
  { token: "Je", logprob: -0.01, bytes: [74, 101] },
  { token: " suis", logprob: -0.02, bytes: [32, 115, 117, 105, 115] },
  { token: " all", logprob: -0.05, bytes: [32, 97, 108, 108] },
  // "é" (0xC3 0xA9) split across two tokens.
  { token: "�", logprob: -0.04, bytes: [195] },
  { token: "�", logprob: -0.03, bytes: [169] },
  { token: " au", logprob: -1.6, bytes: [32, 97, 117] },
  { token: " march", logprob: -0.1, bytes: [32, 109, 97, 114, 99, 104] },
  { token: "é", logprob: -0.02, bytes: [195, 169] },
];

export const learnerTurnEvents = [
  {
    type: "input_audio_buffer.speech_started",
    event_id: "evt_10",
    item_id: "item_l1",
    audio_start_ms: 5200,
  },
  {
    type: "input_audio_buffer.speech_stopped",
    event_id: "evt_11",
    item_id: "item_l1",
    audio_end_ms: 7600,
  },
  {
    type: "input_audio_buffer.committed",
    event_id: "evt_12",
    item_id: "item_l1",
    previous_item_id: "item_t1",
  },
  {
    type: "conversation.item.input_audio_transcription.delta",
    event_id: "evt_13",
    item_id: "item_l1",
    content_index: 0,
    delta: "Je suis allé ",
    logprobs: learnerLogprobs.slice(0, 5),
  },
  {
    type: "conversation.item.input_audio_transcription.delta",
    event_id: "evt_14",
    item_id: "item_l1",
    content_index: 0,
    delta: "au marché",
    logprobs: learnerLogprobs.slice(5),
  },
  {
    type: "conversation.item.input_audio_transcription.completed",
    event_id: "evt_15",
    item_id: "item_l1",
    content_index: 0,
    transcript: "Je suis allé au marché",
    usage,
    logprobs: learnerLogprobs,
  },
] satisfies RealtimeServerEvent[];

export const interruptedReplyEvents = [
  {
    type: "response.created",
    event_id: "evt_20",
    response: { id: "resp_2", status: "in_progress" },
  },
  { type: "output_audio_buffer.started", event_id: "evt_21", response_id: "resp_2" },
  {
    type: "response.output_audio_transcript.delta",
    event_id: "evt_22",
    response_id: "resp_2",
    item_id: "item_t2",
    output_index: 0,
    content_index: 0,
    delta: "Très bien ! Vous êtes allée au marché. Qu’est-ce que",
  },
  // The learner starts talking: semantic VAD interrupts the teacher.
  {
    type: "input_audio_buffer.speech_started",
    event_id: "evt_23",
    item_id: "item_l2",
    audio_start_ms: 11800,
  },
  { type: "output_audio_buffer.cleared", event_id: "evt_24", response_id: "resp_2" },
  {
    type: "conversation.item.truncated",
    event_id: "evt_25",
    item_id: "item_t2",
    content_index: 0,
    audio_end_ms: 2100,
  },
  { type: "response.done", event_id: "evt_26", response: { id: "resp_2", status: "cancelled" } },
] satisfies RealtimeServerEvent[];

/** Events the classroom intentionally ignores (must parse as "ignored", not "invalid"). */
export const ignoredEvents = [
  {
    type: "rate_limits.updated",
    event_id: "evt_30",
    rate_limits: [{ name: "tokens", limit: 1000, remaining: 900, reset_seconds: 30 }],
  },
  {
    type: "response.output_audio.done",
    event_id: "evt_31",
    response_id: "resp_1",
    item_id: "item_t1",
    output_index: 0,
    content_index: 0,
  },
] satisfies RealtimeServerEvent[];

export const errorEvent = {
  type: "error",
  event_id: "evt_40",
  error: {
    type: "invalid_request_error",
    code: "invalid_value",
    message: "Synthetic error",
    param: null,
  },
} satisfies RealtimeServerEvent;

export const fullConversation: RealtimeServerEvent[] = [
  ...greetingEvents,
  ...learnerTurnEvents,
  ...interruptedReplyEvents,
];
