import type { RealtimeServerEvent } from "openai/resources/realtime/realtime";

/**
 * SYNTHETIC learner turns long enough for a learning report (≥ 15 words),
 * typed against the official SDK. Used by the report E2E.
 */
export const REPORT_TURN_1 =
  "Samedi je suis allé au marché avec ma sœur et nous avons acheté des légumes frais.";
export const REPORT_TURN_2 = "Dimanche j’ai resté à la maison parce que il pleuvait beaucoup.";

const usage = { type: "duration", seconds: 4 } as const;

/** SYNTHETIC, uniformly confident logprobs (one token per word) for a transcript. */
function confidentLogprobs(text: string) {
  return text.split(/(?=\s)/).map((token) => ({
    token,
    logprob: -0.02,
    bytes: [...new TextEncoder().encode(token)],
  }));
}

export const reportLearnerEvents = [
  {
    type: "input_audio_buffer.speech_started",
    event_id: "r1",
    item_id: "item_r1",
    audio_start_ms: 4000,
  },
  {
    type: "input_audio_buffer.speech_stopped",
    event_id: "r2",
    item_id: "item_r1",
    audio_end_ms: 10_000,
  },
  {
    type: "conversation.item.input_audio_transcription.completed",
    event_id: "r3",
    item_id: "item_r1",
    content_index: 0,
    transcript: REPORT_TURN_1,
    usage,
  },
  {
    type: "input_audio_buffer.speech_started",
    event_id: "r4",
    item_id: "item_r2",
    audio_start_ms: 12_000,
  },
  {
    type: "input_audio_buffer.speech_stopped",
    event_id: "r5",
    item_id: "item_r2",
    audio_end_ms: 17_000,
  },
  {
    type: "conversation.item.input_audio_transcription.completed",
    event_id: "r6",
    item_id: "item_r2",
    content_index: 0,
    transcript: REPORT_TURN_2,
    // Turn 2 has recognition confidence; turn 1 has none (unknown), so it can be
    // quoted as evidence but never reported as a mistake.
    logprobs: confidentLogprobs(REPORT_TURN_2),
    usage,
  },
] satisfies RealtimeServerEvent[];

/** What the feedback stand-in returns: includes a fabricated quote and correction that must be dropped. */
export const reportFeedbackOutput = {
  summary: "You told a clear story about your weekend. Watch the auxiliary with « rester ».",
  dimensions: {
    fluency: {
      band: "at_level",
      comment: "You kept going naturally.",
      evidence: ["nous avons acheté des légumes frais"],
    },
    grammar: {
      band: "below_level",
      comment: "Rester takes être.",
      evidence: ["j’ai resté à la maison"],
    },
    vocabulary: {
      band: "above_level",
      comment: "Invented evidence.",
      evidence: ["une phrase jamais dite"],
    },
    coherence: {
      band: "at_level",
      comment: "Good connectors.",
      evidence: ["parce que il pleuvait"],
    },
    interaction: { band: "insufficient_evidence", comment: "", evidence: [] },
  },
  strengths: ["Clear chronology of your weekend"],
  improvements: ["Use être with rester in the passé composé"],
  corrections: [
    {
      original: "j’ai resté",
      corrected: "je suis resté",
      explanation: "Rester uses être in the passé composé.",
      category: "conjugation",
      ruleKey: "passe_compose.auxiliary_etre",
      severity: 2,
      confidence: 0.95,
    },
    {
      // Real words from turn 1, but turn 1 has no recognition confidence: dropped.
      original: "nous avons acheté des légumes frais",
      corrected: "nous avons acheté des légumes très frais",
      explanation: "Unknown recognition confidence — must be dropped.",
      category: "vocabulary",
      ruleKey: "other",
      severity: 1,
      confidence: 0.9,
    },
    {
      original: "je mange des pommes",
      corrected: "j’ai mangé des pommes",
      explanation: "Never said — must be dropped.",
      category: "conjugation",
      ruleKey: "present.irregular_verbs",
      severity: 2,
      confidence: 0.9,
    },
  ],
  vocabulary: [
    {
      word: "faire le marché",
      meaning: "to do the market shopping",
      example: "Samedi, j’ai fait le marché.",
    },
  ],
  nextFocus: { ruleKey: "passe_compose.auxiliary_etre", reason: "Practise verbs that take être." },
};
