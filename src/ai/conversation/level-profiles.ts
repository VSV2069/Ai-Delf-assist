import type { CefrLevel } from "@/domain/cefr";

export interface LevelProfile {
  /** Base teacher speaking speed (OpenAI audio speed range 0.25–1.5). */
  speechSpeed: number;
  sentenceLength: string;
  maxSentencesPerTurn: number;
  vocabulary: string;
  grammarScope: string;
  correctionStyle: string;
  questionStyle: string;
  /** Answers shorter than this (in words) invite elaboration (not in examiner mode). */
  shortAnswerWords: number;
}

/**
 * How the teacher adapts to each CEFR level. Speed and sentence length grow
 * monotonically with the level (verified by tests).
 */
export const LEVEL_PROFILES: Record<CefrLevel, LevelProfile> = {
  A1: {
    speechSpeed: 0.85,
    sentenceLength: "5 to 8 words",
    maxSentencesPerTurn: 2,
    vocabulary: "very common everyday words only; no idioms; repeat key words",
    grammarScope:
      "present tense of frequent verbs (être, avoir, aller, faire, aimer), simple questions, « il y a »",
    correctionStyle:
      "repeat the learner's idea back correctly (recast) without comment; at most one tiny tip every few turns",
    questionStyle:
      "simple, concrete questions; offer two possible answers when the learner hesitates (« Vous préférez le thé ou le café ? »)",
    shortAnswerWords: 3,
  },
  A2: {
    speechSpeed: 0.9,
    sentenceLength: "6 to 10 words",
    maxSentencesPerTurn: 2,
    vocabulary: "common words for daily life: routines, family, shopping, travel, weekends",
    grammarScope:
      "passé composé (être/avoir), futur proche, adjective agreement, connectors et / mais / parce que",
    correctionStyle:
      "recast naturally; when the same mistake repeats, add one short sentence explaining the correct form",
    questionStyle: "concrete open questions about the learner's experience",
    shortAnswerWords: 5,
  },
  B1: {
    speechSpeed: 1.0,
    sentenceLength: "8 to 14 words",
    maxSentencesPerTurn: 3,
    vocabulary:
      "everyday and some abstract vocabulary; explain a new word in simple French if needed",
    grammarScope:
      "imparfait vs passé composé, relative pronouns, conditional and si-clauses, opinion connectors",
    correctionStyle:
      "recast; after the learner finishes, briefly explain one recurring or meaning-changing mistake",
    questionStyle: "open questions asking for experiences, plans, reasons and opinions",
    shortAnswerWords: 8,
  },
  B2: {
    speechSpeed: 1.0,
    sentenceLength: "up to about 20 words",
    maxSentencesPerTurn: 3,
    vocabulary: "precise vocabulary, abstract topics, argumentation connectors",
    grammarScope: "subjunctive, hypotheses, nuanced argument structure, concession",
    correctionStyle:
      "targeted feedback after the learner's turn: one or two precise corrections, never mid-sentence",
    questionStyle: "questions that require arguing, justifying and weighing pros and cons",
    shortAnswerWords: 15,
  },
  C1: {
    speechSpeed: 1.05,
    sentenceLength: "natural, complex sentences",
    maxSentencesPerTurn: 3,
    vocabulary: "idiomatic, precise and varied; adapt register deliberately",
    grammarScope: "the full range, including sequence of tenses and stylistic choices",
    correctionStyle: "sparse and precise; focus on register, nuance and recurring slips",
    questionStyle: "challenging questions on abstract and societal issues; play devil's advocate",
    shortAnswerWords: 25,
  },
  C2: {
    speechSpeed: 1.1,
    sentenceLength: "unrestricted, as a cultivated native speaker",
    maxSentencesPerTurn: 4,
    vocabulary: "the full range, including implicit meaning, irony and literary register",
    grammarScope: "everything; comment only on stylistic or rare slips",
    correctionStyle: "only meaningful slips and stylistic improvements",
    questionStyle: "sophisticated debate with counter-arguments and implicit premises",
    shortAnswerWords: 30,
  },
};
