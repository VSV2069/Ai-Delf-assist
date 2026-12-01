import type { CefrLevel } from "@/domain/cefr";
import type { ComprehensionQuestion, LearningMaterialSeed } from "@/domain/materials";

/**
 * Compact builders for the practice test banks (reading-bank, listening-bank,
 * writing-bank). Every text is an original practice text written for this
 * app; the seed tests validate each item against the domain schemas.
 */
export const ORIGINAL_SOURCE = "Original practice text written for DELF AI Examiner" as const;

type FrEn = { fr: string; en: string };

/** A comprehension question: prompt, options, index of the right one, why (English). */
export function q(
  promptFr: string,
  options: string[],
  answerIndex: number,
  explanationEn: string,
): ComprehensionQuestion {
  return { promptFr, options, answerIndex, explanationEn };
}

/** FNV-1a, for a stable spread of answer positions. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 0x01000193) >>> 0;
  }
  return value;
}

/**
 * Rotates each question's options so the right answer lands on a stable,
 * evenly spread position (authors write the options in any order). The
 * relative order of the options is kept; explanations quote the text, never
 * a letter, so they stay correct.
 */
export function spreadAnswers(slug: string, questions: ComprehensionQuestion[]) {
  return questions.map((question, index): ComprehensionQuestion => {
    const count = question.options.length;
    const target = hash(`${slug}:${index}`) % count;
    const shift = (target - question.answerIndex + count) % count;
    const options = question.options.map(
      (_, position) => question.options[(position - shift + count) % count]!,
    );
    return { ...question, options, answerIndex: target };
  });
}

const gloss = (pairs: [string, string][]): FrEn[] => pairs.map(([fr, en]) => ({ fr, en }));

interface Common {
  slug: string;
  level: CefrLevel;
  title: string;
  summary: string;
  tags: string[];
  minutes: number;
}

export function readingTest(
  test: Common & {
    titleFr: string;
    text: string;
    questions: ComprehensionQuestion[];
    glossary?: [string, string][];
  },
): LearningMaterialSeed {
  return {
    slug: test.slug,
    level: test.level,
    title: test.title,
    summary: test.summary,
    tags: test.tags,
    estimatedMinutes: test.minutes,
    content: {
      type: "reading",
      textTitleFr: test.titleFr,
      textFr: test.text,
      sourceLabel: ORIGINAL_SOURCE,
      questions: spreadAnswers(test.slug, test.questions),
      glossary: gloss(test.glossary ?? []),
    },
  };
}

export function listeningTest(
  test: Common & {
    contextEn: string;
    script: string;
    questions: ComprehensionQuestion[];
    glossary?: [string, string][];
  },
): LearningMaterialSeed {
  return {
    slug: test.slug,
    level: test.level,
    title: test.title,
    summary: test.summary,
    tags: test.tags,
    estimatedMinutes: test.minutes,
    content: {
      type: "listening",
      contextEn: test.contextEn,
      scriptFr: test.script,
      sourceLabel: ORIGINAL_SOURCE,
      questions: spreadAnswers(test.slug, test.questions),
      glossary: gloss(test.glossary ?? []),
    },
  };
}

export function writingTask(
  test: Common & {
    taskFr: string;
    taskEn: string;
    words: [number, number];
    criteria: string[];
    phrases: [string, string][];
    model: string;
  },
): LearningMaterialSeed {
  return {
    slug: test.slug,
    level: test.level,
    title: test.title,
    summary: test.summary,
    tags: test.tags,
    estimatedMinutes: test.minutes,
    content: {
      type: "writing",
      taskFr: test.taskFr,
      taskEn: test.taskEn,
      minWords: test.words[0],
      maxWords: test.words[1],
      criteriaEn: test.criteria,
      usefulPhrases: gloss(test.phrases),
      modelAnswerFr: test.model,
    },
  };
}
