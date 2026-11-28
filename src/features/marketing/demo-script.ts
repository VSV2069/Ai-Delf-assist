/**
 * Scripted classroom demonstration for the landing page.
 *
 * This is NOT a live AI session and is always labelled as a scripted demo
 * in the UI. It illustrates real product behaviour: level-adapted questions,
 * pause handling, corrections after the learner finishes and evidence-based
 * insights.
 */

export type DemoSpeaker = "teacher" | "student" | "system";

export type DemoInsight =
  | { type: "correction"; label: string; original: string; corrected: string; note: string }
  | { type: "vocabulary"; label: string; original: string; suggestion: string; note: string }
  | { type: "pause"; label: string; note: string }
  | { type: "strength"; label: string; note: string };

export interface DemoMetrics {
  speakingSeconds: number;
  wordsPerMinute: number | null;
  longPauses: number;
}

export interface DemoStep {
  id: string;
  speaker: DemoSpeaker;
  text: string;
  /** How long this step stays "current" before the next one appears. */
  holdMs: number;
  insights?: DemoInsight[];
  metrics: DemoMetrics;
}

export const DEMO_LEVEL = "B1" as const;
export const DEMO_MODE_LABEL = "Friendly teacher";

export const DEMO_SCRIPT: readonly DemoStep[] = [
  {
    id: "t1",
    speaker: "teacher",
    text: "Bonjour ! Alors, qu’avez-vous fait le week-end dernier ?",
    holdMs: 3200,
    metrics: { speakingSeconds: 0, wordsPerMinute: null, longPauses: 0 },
  },
  {
    id: "s1",
    speaker: "student",
    text: "Samedi, j’ai allé au marché avec ma sœur… euh…",
    holdMs: 2400,
    insights: [
      {
        type: "correction",
        label: "Passé composé · auxiliary",
        original: "j’ai allé",
        corrected: "je suis allé(e)",
        note: "Aller forms its passé composé with être, not avoir.",
      },
    ],
    metrics: { speakingSeconds: 6, wordsPerMinute: 82, longPauses: 0 },
  },
  {
    id: "p1",
    speaker: "system",
    text: "Pause detected · 6 seconds",
    holdMs: 1800,
    insights: [
      {
        type: "pause",
        label: "Long pause",
        note: "A natural thinking pause. Camille waits, then encourages you gently instead of interrupting.",
      },
    ],
    metrics: { speakingSeconds: 6, wordsPerMinute: 82, longPauses: 1 },
  },
  {
    id: "t2",
    speaker: "teacher",
    text: "Prenez votre temps. Vous pouvez continuer.",
    holdMs: 2600,
    metrics: { speakingSeconds: 6, wordsPerMinute: 82, longPauses: 1 },
  },
  {
    id: "s2",
    speaker: "student",
    text: "Nous avons acheté des légumes, et après on a mangé dans un petit restaurant. C’était très bon.",
    holdMs: 3400,
    insights: [
      {
        type: "vocabulary",
        label: "Vocabulary upgrade",
        original: "très bon",
        suggestion: "délicieux · un vrai régal",
        note: "More precise adjectives make a B1 answer sound natural.",
      },
    ],
    metrics: { speakingSeconds: 15, wordsPerMinute: 96, longPauses: 1 },
  },
  {
    id: "t3",
    speaker: "teacher",
    text: "Très bien ! Petite remarque : avec « aller », on utilise être — « je suis allé(e) au marché ». Pourquoi avez-vous choisi ce restaurant ?",
    holdMs: 4400,
    metrics: { speakingSeconds: 15, wordsPerMinute: 96, longPauses: 1 },
  },
  {
    id: "s3",
    speaker: "student",
    text: "Parce qu’un ami me l’a recommandé, et les prix étaient raisonnables.",
    holdMs: 3000,
    insights: [
      {
        type: "strength",
        label: "Well done",
        note: "Correct pronoun order in « me l’a recommandé » and a clear reason with « parce que ».",
      },
    ],
    metrics: { speakingSeconds: 21, wordsPerMinute: 101, longPauses: 1 },
  },
  {
    id: "t4",
    speaker: "teacher",
    text: "Excellent. Et qu’est-ce que vous avez commandé ?",
    holdMs: 2500,
    metrics: { speakingSeconds: 21, wordsPerMinute: 101, longPauses: 1 },
  },
];

/** Insights revealed by the first `visibleCount` steps, newest first. */
export function insightsUpTo(
  visibleCount: number,
  script: readonly DemoStep[] = DEMO_SCRIPT,
): DemoInsight[] {
  return script
    .slice(0, Math.max(0, visibleCount))
    .flatMap((step) => step.insights ?? [])
    .reverse();
}

/** Metrics after the first `visibleCount` steps. */
export function metricsAt(
  visibleCount: number,
  script: readonly DemoStep[] = DEMO_SCRIPT,
): DemoMetrics {
  const step = script[Math.min(visibleCount, script.length) - 1];
  return step?.metrics ?? { speakingSeconds: 0, wordsPerMinute: null, longPauses: 0 };
}
