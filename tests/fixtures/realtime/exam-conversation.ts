import type { RealtimeServerEvent } from "openai/resources/realtime/realtime";

/**
 * SYNTHETIC DELF B1 candidate turns (one per task), typed against the
 * official SDK, and what the exam-evaluation stand-in returns. Written for
 * the tests — not a real candidate, not exam material.
 */
export const EXAM_TURNS = {
  entretien_dirige:
    "Je m'appelle Sami, j'habite à Lyon depuis trois ans et je travaille dans une petite librairie du centre.",
  exercice_interaction:
    "Je comprends ton idée, mais je préfère qu'on adopte un chat parce que l'appartement est trop petit pour un chien.",
  point_de_vue:
    "À mon avis, le télétravail est une bonne chose parce que les gens perdent moins de temps dans les transports.",
} as const;

export function learnerTurnEvents(key: keyof typeof EXAM_TURNS, n: number): RealtimeServerEvent[] {
  const item = `item_exam_${n}`;
  return [
    {
      type: "input_audio_buffer.speech_started",
      event_id: `ex${n}_1`,
      item_id: item,
      audio_start_ms: n * 10_000,
    },
    {
      type: "input_audio_buffer.speech_stopped",
      event_id: `ex${n}_2`,
      item_id: item,
      audio_end_ms: n * 10_000 + 6000,
    },
    {
      type: "conversation.item.input_audio_transcription.completed",
      event_id: `ex${n}_3`,
      item_id: item,
      content_index: 0,
      transcript: EXAM_TURNS[key],
      usage: { type: "duration", seconds: 6 },
    },
  ] satisfies RealtimeServerEvent[];
}

/** Model answer: includes a pronunciation rating and an invented quote, both must be dropped. */
export const examEvaluationOutput = {
  criteria: [
    {
      key: "tache_entretien",
      levelIndex: 2,
      justification: "Presents themself clearly with simple details.",
      evidence: ["j'habite à Lyon depuis trois ans"],
    },
    {
      key: "tache_interaction",
      levelIndex: 3,
      justification: "Argues and proposes a solution.",
      evidence: ["je préfère qu'on adopte un chat"],
    },
    {
      key: "tache_point_de_vue",
      levelIndex: 3,
      justification: "Invented evidence: must be rejected.",
      evidence: ["Le télétravail détruit la société moderne"],
    },
    {
      key: "lexique",
      levelIndex: 2,
      justification: "Adequate everyday vocabulary.",
      evidence: ["perdent moins de temps dans les transports"],
    },
    {
      key: "morphosyntaxe",
      levelIndex: 2,
      justification: "Simple structures used correctly, including the subjunctive.",
      evidence: ["je préfère qu'on adopte un chat"],
    },
    { key: "phonologie", levelIndex: 3, justification: "Lovely accent.", evidence: ["Sami"] },
  ],
  strengths: ["Justifies choices with « parce que »."],
  weaknesses: ["Answers stay short; develop each idea."],
  recommendations: ["Practise a 3-minute point of view with two arguments and an example."],
};
