/** Learning Center areas: the catalogue kind behind each, and how it is presented. */
export const LEARN_AREAS = [
  {
    key: "speaking",
    kind: "speaking_topic",
    title: "Speaking",
    description: "Topic conversations with your AI teacher — the heart of your practice.",
  },
  {
    key: "grammar",
    kind: "grammar_lesson",
    title: "Grammar",
    description: "Short explanations, common mistakes and exercises you can check yourself.",
  },
  {
    key: "listening",
    kind: "listening",
    title: "Listening",
    description: "Original recordings read by an AI voice, with comprehension questions.",
  },
  {
    key: "reading",
    kind: "reading",
    title: "Reading",
    description: "Original texts with questions and a glossary.",
  },
  {
    key: "writing",
    kind: "writing",
    title: "Writing",
    description: "Writing tasks with AI feedback on your own words.",
  },
  {
    key: "pronunciation",
    kind: "pronunciation",
    title: "Pronunciation",
    description:
      "Minimal pairs with a model voice; record yourself and listen back on your device.",
  },
] as const;

export type LearnArea = (typeof LEARN_AREAS)[number];
export type LearnAreaKey = LearnArea["key"];
export type LearnKind = LearnArea["kind"];

export function learnArea(key: string): LearnArea | null {
  return LEARN_AREAS.find((area) => area.key === key) ?? null;
}

export function areaForKind(kind: string): LearnArea | null {
  return LEARN_AREAS.find((area) => area.kind === kind) ?? null;
}
