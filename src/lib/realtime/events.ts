import { z } from "zod";

/**
 * The subset of OpenAI Realtime server events the classroom consumes,
 * validated with Zod because they arrive over the network. Field names are
 * checked against the official SDK types in `events.test.ts` (see
 * docs/AI_SYSTEM.md §1 for the verification record).
 */
const logprobSchema = z.object({
  token: z.string(),
  logprob: z.number(),
  bytes: z.array(z.number().int().min(0).max(255)),
});
export type TokenLogprob = z.infer<typeof logprobSchema>;

const responseSchema = z.object({
  id: z.string().optional(),
  status: z.enum(["completed", "cancelled", "failed", "incomplete", "in_progress"]).optional(),
  /** Null for out-of-band responses (`conversation: "none"`). */
  conversation_id: z.string().nullish(),
  /** Echo of the `metadata` sent with `response.create` (identifies our out-of-band requests). */
  metadata: z.record(z.string(), z.string()).nullish(),
  /** Output items; only text content is read (out-of-band text responses). */
  output: z
    .array(
      z.object({
        type: z.string(),
        content: z
          .array(z.object({ text: z.string().nullish(), transcript: z.string().nullish() }))
          .nullish(),
      }),
    )
    .nullish(),
});

export const realtimeEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("session.created") }),
  z.object({ type: z.literal("session.updated") }),
  z.object({
    type: z.literal("input_audio_buffer.speech_started"),
    item_id: z.string(),
    audio_start_ms: z.number(),
  }),
  z.object({
    type: z.literal("input_audio_buffer.speech_stopped"),
    item_id: z.string(),
    audio_end_ms: z.number(),
  }),
  z.object({
    type: z.literal("input_audio_buffer.committed"),
    item_id: z.string(),
    previous_item_id: z.string().nullish(),
  }),
  z.object({
    type: z.literal("conversation.item.input_audio_transcription.delta"),
    item_id: z.string(),
    delta: z.string().optional(),
    logprobs: z.array(logprobSchema).nullish(),
  }),
  z.object({
    type: z.literal("conversation.item.input_audio_transcription.completed"),
    item_id: z.string(),
    transcript: z.string(),
    logprobs: z.array(logprobSchema).nullish(),
  }),
  z.object({
    type: z.literal("conversation.item.input_audio_transcription.failed"),
    item_id: z.string(),
    error: z.object({ code: z.string().optional(), message: z.string().optional() }),
  }),
  z.object({ type: z.literal("conversation.item.truncated"), item_id: z.string() }),
  z.object({ type: z.literal("response.created"), response: responseSchema }),
  z.object({
    type: z.literal("response.output_audio_transcript.delta"),
    response_id: z.string(),
    item_id: z.string(),
    delta: z.string(),
  }),
  z.object({
    type: z.literal("response.output_audio_transcript.done"),
    response_id: z.string(),
    item_id: z.string(),
    transcript: z.string(),
  }),
  z.object({ type: z.literal("output_audio_buffer.started"), response_id: z.string() }),
  z.object({ type: z.literal("output_audio_buffer.stopped"), response_id: z.string() }),
  z.object({ type: z.literal("output_audio_buffer.cleared"), response_id: z.string() }),
  z.object({ type: z.literal("response.done"), response: responseSchema }),
  z.object({
    type: z.literal("error"),
    error: z.object({
      type: z.string(),
      message: z.string(),
      code: z.string().nullish(),
      param: z.string().nullish(),
    }),
  }),
]);

export type RealtimeEvent = z.infer<typeof realtimeEventSchema>;
export type RealtimeEventType = RealtimeEvent["type"];

const HANDLED_TYPES = new Set<string>(
  realtimeEventSchema.options.map((option) => option.shape.type.value),
);

export type ParsedServerMessage =
  | { kind: "event"; event: RealtimeEvent }
  /** A valid event the classroom does not use (deltas of audio, rate limits…). */
  | { kind: "ignored"; type: string }
  | { kind: "invalid" };

/** Parses one data-channel message. Never throws. */
export function parseServerMessage(data: unknown): ParsedServerMessage {
  if (typeof data !== "string") return { kind: "invalid" };
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return { kind: "invalid" };
  }
  if (!value || typeof value !== "object" || !("type" in value) || typeof value.type !== "string") {
    return { kind: "invalid" };
  }
  if (!HANDLED_TYPES.has(value.type)) return { kind: "ignored", type: value.type };
  const parsed = realtimeEventSchema.safeParse(value);
  return parsed.success ? { kind: "event", event: parsed.data } : { kind: "invalid" };
}
