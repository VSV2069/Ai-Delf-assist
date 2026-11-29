import { z } from "zod";

import { CEFR_LEVELS } from "@/domain/cefr";

/**
 * Versioned DELF/DALF speaking-exam definitions (pure data + Zod).
 * Structures come from the research record in docs/PRODUCT_REQUIREMENTS.md §7.
 * Anything not read from the official France Éducation international PDFs is
 * flagged `unverified` and shown as such — never presented as official.
 */
export const EXAM_CODES = [
  "delf_a1",
  "delf_a2",
  "delf_b1",
  "delf_b2",
  "dalf_c1",
  "dalf_c2",
] as const;
export type ExamCode = (typeof EXAM_CODES)[number];

const key = z.string().regex(/^[a-z0-9_]{1,64}$/);
const minutes = z
  .object({ min: z.number().positive(), max: z.number().positive() })
  .refine((range) => range.min <= range.max, "min must not exceed max");
const verification = z.enum(["verified", "unverified"]);

export const STAGE_KINDS = [
  "guided_interview",
  "information_exchange",
  "simulated_dialogue",
  "monologue",
  "interaction",
  "point_of_view",
  "expose",
  "discussion",
  "summary",
  "debate",
] as const;

export const stageSchema = z.object({
  key,
  /** English title shown in the UI. */
  title: z.string().min(3),
  /** Official French name of the task. */
  officialName: z.string().min(3),
  kind: z.enum(STAGE_KINDS),
  duration: minutes,
  /** What the candidate does, in plain English. */
  candidateBriefEn: z.string().min(20),
  examiner: z.object({
    /** "examiner" = neutral interviewer; "role_play" = plays a character in the situation. */
    role: z.enum(["examiner", "role_play"]),
    speaksFirst: z.boolean(),
    /** Neutral relaunch phrases the examiner may use (no hints, no corrections). */
    neutralPrompts: z.array(z.string().min(3)).min(1),
    /** Contrary or follow-up stance in debates. */
    challengesCandidate: z.boolean().default(false),
  }),
  /** The scenario supplies material for this stage (role-play, document, cards…). */
  usesScenario: z.boolean(),
});
export type ExamStage = z.infer<typeof stageSchema>;

const criterionLevelSchema = z.object({
  label: z.string().min(2),
  /** Null when the official points are not known: performance level only. */
  points: z.number().min(0).nullable(),
});

export const criterionSchema = z.object({
  key,
  label: z.string().min(3),
  officialLabel: z.string().min(3),
  /** Task criterion (scored on one stage) or a whole-performance criterion. */
  stageKey: key.nullable(),
  levels: z.array(criterionLevelSchema).min(2),
  verification,
});
export type ExamCriterion = z.infer<typeof criterionSchema>;

export const examDefinitionSchema = z
  .object({
    code: z.enum(EXAM_CODES),
    family: z.enum(["DELF", "DALF"]),
    level: z.enum(CEFR_LEVELS),
    version: z.string().regex(/^\d{4}\.\d{2}\.\d+$/),
    name: z.string().min(3),
    officialTestName: z.string().min(3),
    speakingTime: minutes,
    preparation: z.object({
      minutes: z.number().min(0),
      /** Stages the preparation is for (empty when there is none). */
      forStages: z.array(key),
      /** e.g. C2: listen to an audio document twice before preparing. */
      beforePreparationEn: z.string().nullable(),
      /** Times the candidate hears the audio document before preparing (C2: twice). */
      listenings: z.int().min(0).max(3).default(0),
      notesAllowed: z.boolean(),
    }),
    stages: z.array(stageSchema).min(1),
    rubric: z.object({
      version: z.string().regex(/^\d{4}\.\d{2}\.\d+$/),
      maxScore: z.number().positive(),
      /** "levels_only" when criterion points are unknown: no totals are computed. */
      scoring: z.enum(["points", "levels_only"]),
      /** Minimum for this test inside the full diploma (eliminatory mark). */
      eliminatoryMark: z.number().min(0),
      criteria: z.array(criterionSchema).min(1),
    }),
    verification: z.object({
      status: verification,
      checkedOn: z.iso.date(),
      sources: z.array(z.string().min(5)).min(1),
      notes: z.string(),
    }),
  })
  .superRefine((exam, ctx) => {
    const stageKeys = new Set<string>();
    for (const stage of exam.stages) {
      if (stageKeys.has(stage.key))
        ctx.addIssue({ code: "custom", message: `duplicate stage ${stage.key}` });
      stageKeys.add(stage.key);
    }
    for (const stageKey of exam.preparation.forStages) {
      if (!stageKeys.has(stageKey))
        ctx.addIssue({ code: "custom", message: `preparation for unknown stage ${stageKey}` });
    }
    const criterionKeys = new Set<string>();
    for (const criterion of exam.rubric.criteria) {
      if (criterionKeys.has(criterion.key))
        ctx.addIssue({ code: "custom", message: `duplicate criterion ${criterion.key}` });
      criterionKeys.add(criterion.key);
      if (criterion.stageKey && !stageKeys.has(criterion.stageKey)) {
        ctx.addIssue({
          code: "custom",
          message: `criterion ${criterion.key} targets unknown stage`,
        });
      }
      const points = criterion.levels.map((level) => level.points);
      if (exam.rubric.scoring === "points" && points.some((value) => value === null)) {
        ctx.addIssue({ code: "custom", message: `criterion ${criterion.key} needs points` });
      }
      if (points.every((value) => value !== null)) {
        for (let index = 1; index < points.length; index++) {
          if ((points[index] as number) <= (points[index - 1] as number)) {
            ctx.addIssue({
              code: "custom",
              message: `criterion ${criterion.key} levels must increase`,
            });
          }
        }
      }
    }
    if (exam.rubric.scoring === "points") {
      const max = exam.rubric.criteria.reduce(
        (sum, criterion) => sum + (criterion.levels.at(-1)?.points ?? 0),
        0,
      );
      if (Math.abs(max - exam.rubric.maxScore) > 1e-9) {
        ctx.addIssue({
          code: "custom",
          message: `criteria add up to ${max}, not ${exam.rubric.maxScore}`,
        });
      }
    }
    if (!exam.code.endsWith(exam.level.toLowerCase())) {
      ctx.addIssue({ code: "custom", message: "code and level disagree" });
    }
    if (
      exam.verification.status === "verified" &&
      exam.rubric.criteria.some((c) => c.verification !== "verified")
    ) {
      ctx.addIssue({ code: "custom", message: "a verified exam cannot have unverified criteria" });
    }
  });
export type ExamDefinition = z.infer<typeof examDefinitionSchema>;

// ── Scenarios: original practice material per stage ────────────────────────
const documentSchema = z.object({
  title: z.string().min(3),
  /** Original text written for this app (never copied from exam papers). */
  body: z.string().min(80),
  sourceLabel: z.string().min(3),
});

export const stageMaterialSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("questions"), questionsFr: z.array(z.string().min(5)).min(3) }),
  z.object({ type: z.literal("keyword_cards"), cardsFr: z.array(z.string().min(2)).min(6) }),
  z.object({
    type: z.literal("role_play"),
    situationFr: z.string().min(30),
    situationEn: z.string().min(20),
    examinerRoleEn: z.string().min(10),
    candidateGoalsEn: z.array(z.string().min(5)).min(1),
  }),
  z.object({
    type: z.literal("topic"),
    subjectFr: z.string().min(10),
    promptsFr: z.array(z.string().min(5)).min(2),
  }),
  z.object({
    type: z.literal("document"),
    document: documentSchema,
    taskFr: z.string().min(20),
    examinerStanceEn: z.string().min(10).nullable(),
  }),
  z.object({
    type: z.literal("dossier"),
    themeFr: z.string().min(5),
    documents: z.array(documentSchema).min(2).max(4),
    questionFr: z.string().min(15),
  }),
  z.object({
    type: z.literal("audio_document"),
    titleFr: z.string().min(3),
    /** Script to be read by text-to-speech; never played as a real recording. */
    scriptFr: z.string().min(300).max(4096),
    taskFr: z.string().min(20),
  }),
]);
export type StageMaterial = z.infer<typeof stageMaterialSchema>;

export const scenarioSchema = z.object({
  key: z.string().regex(/^[a-z0-9_-]{1,80}$/),
  title: z.string().min(3),
  theme: z.string().min(3),
  /** Material by stage key. */
  stages: z.record(key, stageMaterialSchema),
});
export type ExamScenario = z.infer<typeof scenarioSchema>;

export const scenarioFileSchema = z.object({
  code: z.enum(EXAM_CODES),
  scenarios: z.array(scenarioSchema).min(1),
});
