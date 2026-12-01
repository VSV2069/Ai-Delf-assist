import { z } from "zod";

import { CEFR_LEVELS } from "./cefr";
import { isLanguageRuleKey } from "./language-rules";
import { PRONUNCIATION_FOCUS } from "./pronunciation";

/**
 * Schemas for `learning_materials.content` (jsonb). The database stores the
 * JSON; these schemas are the contract for reading and seeding it.
 */

const slug = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug must be kebab-case");

const ruleKey = z.string().refine(isLanguageRuleKey, "unknown language rule key");

const frEn = z.object({ fr: z.string().min(1), en: z.string().min(1) });

export const speakingTopicContentSchema = z.object({
  type: z.literal("speaking_topic"),
  /** Short brief shown to the learner before the conversation (English UI). */
  briefEn: z.string().min(20).max(400),
  /** The teacher's first question. */
  openingQuestionFr: z.string().min(5),
  followUpQuestionsFr: z.array(z.string().min(5)).min(2).max(8),
  /** Can-do objectives for the session. */
  objectivesEn: z.array(z.string().min(5)).min(1).max(4),
  usefulExpressions: z.array(frEn).min(3).max(10),
  grammarFocus: z.array(ruleKey).max(3),
});

const fillBlankExercise = z.object({
  type: z.literal("fill_blank"),
  promptFr: z.string().includes("___", { message: "fill_blank prompts need a ___ gap" }),
  answer: z.string().min(1),
  acceptedAnswers: z.array(z.string().min(1)).default([]),
  explanationEn: z.string().min(5),
});

const multipleChoiceExercise = z
  .object({
    type: z.literal("multiple_choice"),
    promptFr: z.string().min(3),
    options: z.array(z.string().min(1)).min(2).max(5),
    answerIndex: z.number().int().min(0),
    explanationEn: z.string().min(5),
  })
  .refine((exercise) => exercise.answerIndex < exercise.options.length, {
    message: "answerIndex out of range",
  });

export const grammarExerciseSchema = z.union([fillBlankExercise, multipleChoiceExercise]);

export const grammarLessonContentSchema = z.object({
  type: z.literal("grammar_lesson"),
  ruleKey,
  explanationEn: z.string().min(40),
  examples: z.array(frEn).min(2).max(8),
  commonMistakes: z
    .array(
      z.object({ wrong: z.string().min(1), right: z.string().min(1), whyEn: z.string().min(5) }),
    )
    .min(1)
    .max(5),
  exercises: z.array(grammarExerciseSchema).min(3).max(12),
});

/** Comprehension question (listening, reading). */
export const comprehensionQuestionSchema = z
  .object({
    promptFr: z.string().min(3),
    options: z.array(z.string().min(1)).min(2).max(5),
    answerIndex: z.number().int().min(0),
    explanationEn: z.string().min(5),
  })
  .refine((question) => question.answerIndex < question.options.length, {
    message: "answerIndex out of range",
  });

const ORIGINAL_SOURCE = "Original practice text written for DELF AI Examiner";

export const listeningContentSchema = z.object({
  type: z.literal("listening"),
  /** What the learner will hear (shown before listening). */
  contextEn: z.string().min(20).max(300),
  /** Original script, read by text-to-speech (≤ 4096 characters, the TTS input limit). */
  scriptFr: z.string().min(200).max(4096),
  sourceLabel: z.literal(ORIGINAL_SOURCE),
  questions: z.array(comprehensionQuestionSchema).min(3).max(6),
  glossary: z.array(frEn).max(8),
});

export const readingContentSchema = z.object({
  type: z.literal("reading"),
  textTitleFr: z.string().min(3).max(160),
  textFr: z.string().min(300).max(6000),
  sourceLabel: z.literal(ORIGINAL_SOURCE),
  questions: z.array(comprehensionQuestionSchema).min(3).max(8),
  glossary: z.array(frEn).max(8),
});

export const writingContentSchema = z
  .object({
    type: z.literal("writing"),
    taskFr: z.string().min(20).max(600),
    taskEn: z.string().min(20).max(600),
    minWords: z.int().min(20).max(400),
    maxWords: z.int().min(30).max(500),
    /** What the feedback looks at, in plain English. */
    criteriaEn: z.array(z.string().min(5)).min(2).max(5),
    usefulPhrases: z.array(frEn).min(3).max(8),
    /**
     * One possible answer (original), hidden until the learner asks for it.
     * Optional so rows seeded before it existed still parse; every seed item has one
     * (checked in `seed-sql.test.ts`).
     */
    modelAnswerFr: z.string().min(40).max(4000).optional(),
  })
  .refine((content) => content.minWords < content.maxWords, {
    message: "minWords must be below maxWords",
  });

export const pronunciationContentSchema = z.object({
  type: z.literal("pronunciation"),
  focus: z.enum(PRONUNCIATION_FOCUS),
  explanationEn: z.string().min(40),
  tipsEn: z.array(z.string().min(10)).min(2).max(5),
  minimalPairs: z
    .array(z.object({ a: z.string().min(1), b: z.string().min(1), noteEn: z.string().optional() }))
    .min(3)
    .max(8),
  practiceSentencesFr: z.array(z.string().min(5)).min(2).max(5),
});

export const materialContentSchema = z.discriminatedUnion("type", [
  speakingTopicContentSchema,
  grammarLessonContentSchema,
  listeningContentSchema,
  readingContentSchema,
  writingContentSchema,
  pronunciationContentSchema,
]);

export type SpeakingTopicContent = z.infer<typeof speakingTopicContentSchema>;
export type GrammarLessonContent = z.infer<typeof grammarLessonContentSchema>;
export type ListeningContent = z.infer<typeof listeningContentSchema>;
export type ReadingContent = z.infer<typeof readingContentSchema>;
export type WritingContent = z.infer<typeof writingContentSchema>;
export type PronunciationContent = z.infer<typeof pronunciationContentSchema>;
export type ComprehensionQuestion = z.infer<typeof comprehensionQuestionSchema>;

/** The text read aloud for a pronunciation set: each pair, then the sentences. */
export function pronunciationScript(content: PronunciationContent): string {
  return [
    ...content.minimalPairs.map((pair) => `${pair.a}… ${pair.b}.`),
    ...content.practiceSentencesFr,
  ].join("\n");
}
export type MaterialContent = z.infer<typeof materialContentSchema>;

export const learningMaterialSeedSchema = z
  .object({
    slug,
    level: z.enum(CEFR_LEVELS),
    title: z.string().min(1).max(160),
    summary: z.string().max(600),
    tags: z.array(z.string().min(1).max(40)).max(10),
    estimatedMinutes: z.number().int().min(1).max(240),
    content: materialContentSchema,
  })
  .transform((material) => ({ ...material, kind: material.content.type }));

export type LearningMaterialSeed = z.input<typeof learningMaterialSeedSchema>;

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "expression",
  "preposition",
  "conjunction",
  "pronoun",
  "other",
] as const;

export const vocabularySeedSchema = z
  .object({
    lemma: z.string().min(1).max(120),
    partOfSpeech: z.enum(PARTS_OF_SPEECH),
    level: z.enum(CEFR_LEVELS),
    gender: z.enum(["m", "f", "m/f"]).optional(),
    translationEn: z.string().min(1).max(200),
    exampleFr: z.string().min(3).max(400),
    exampleEn: z.string().min(3).max(400),
    tags: z.array(z.string().min(1).max(40)).max(6).default([]),
  })
  .refine((item) => item.partOfSpeech !== "noun" || item.gender !== undefined, {
    message: "nouns need a gender",
  });

export type VocabularySeed = z.input<typeof vocabularySeedSchema>;
