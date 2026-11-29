import { describe, expect, it } from "vitest";

import { CEFR_LEVELS } from "@/domain/cefr";

import {
  EXAM_CODES,
  EXAMS,
  examDefinitionSchema,
  examForLevel,
  getExam,
  getScenarios,
  isExamCode,
  maxPoints,
  pickScenario,
} from ".";

describe("exam definitions", () => {
  it("covers every CEFR level with one exam, in order", () => {
    expect(EXAMS.map((exam) => exam.code)).toEqual(EXAM_CODES);
    expect(EXAMS.map((exam) => exam.level)).toEqual(CEFR_LEVELS);
  });

  it("matches the database check on exam codes", () => {
    for (const exam of EXAMS) expect(exam.code).toMatch(/^(delf_(a1|a2|b1|b2)|dalf_(c1|c2))$/);
  });

  it("adds criteria up to the maximum score when scored by points", () => {
    for (const exam of EXAMS.filter((item) => item.rubric.scoring === "points")) {
      expect(maxPoints(exam), exam.code).toBe(exam.rubric.maxScore);
      expect(exam.rubric.maxScore).toBe(25);
      expect(exam.rubric.eliminatoryMark).toBe(5);
    }
    const c2 = getExam("dalf_c2");
    expect(c2.rubric).toMatchObject({ scoring: "levels_only", maxScore: 50, eliminatoryMark: 10 });
    expect(maxPoints(c2)).toBeNull();
  });

  it("has one criterion per task plus vocabulary, grammar and pronunciation", () => {
    for (const exam of EXAMS) {
      const taskCriteria = exam.rubric.criteria.filter((criterion) => criterion.stageKey !== null);
      expect(taskCriteria.map((criterion) => criterion.stageKey).sort(), exam.code).toEqual(
        exam.stages.map((stage) => stage.key).sort(),
      );
      expect(exam.rubric.criteria.map((criterion) => criterion.key)).toEqual(
        expect.arrayContaining(["lexique", "morphosyntaxe", "phonologie"]),
      );
    }
  });

  it("is honest about verification: nothing is marked verified while FEI is unreachable", () => {
    for (const exam of EXAMS) {
      expect(exam.verification.status).toBe("unverified");
      expect(
        exam.rubric.criteria.every((criterion) => criterion.verification === "unverified"),
      ).toBe(true);
      expect(exam.verification.notes.length).toBeGreaterThan(10);
    }
  });

  it("keeps timings within the researched speaking time", () => {
    for (const exam of EXAMS) {
      const minTotal = exam.stages.reduce((sum, stage) => sum + stage.duration.min, 0);
      expect(minTotal, exam.code).toBeLessThanOrEqual(exam.speakingTime.max);
    }
  });

  it("rejects inconsistent definitions", () => {
    const b1 = getExam("delf_b1");
    const broken = {
      ...b1,
      rubric: { ...b1.rubric, criteria: b1.rubric.criteria.slice(1) },
    };
    expect(examDefinitionSchema.safeParse(broken).success).toBe(false);
    const badStage = { ...b1, preparation: { ...b1.preparation, forStages: ["nope"] } };
    expect(examDefinitionSchema.safeParse(badStage).success).toBe(false);
    const verifiedLie = { ...b1, verification: { ...b1.verification, status: "verified" } };
    expect(examDefinitionSchema.safeParse(verifiedLie).success).toBe(false);
  });
});

describe("listening", () => {
  it("is only used where every scenario has an audio document to prepare", () => {
    for (const exam of EXAMS) {
      const audioStages = (scenario: ReturnType<typeof getScenarios>[number]) =>
        exam.preparation.forStages.filter((key) => scenario.stages[key]?.type === "audio_document");
      for (const scenario of getScenarios(exam.code)) {
        expect(audioStages(scenario).length > 0, `${exam.code}/${scenario.key}`).toBe(
          exam.preparation.listenings > 0,
        );
      }
    }
  });
});

describe("scenarios", () => {
  it("give material for exactly the stages that need it", () => {
    for (const exam of EXAMS) {
      const needed = exam.stages
        .filter((stage) => stage.usesScenario)
        .map((stage) => stage.key)
        .sort();
      const scenarios = getScenarios(exam.code);
      expect(scenarios.length, exam.code).toBeGreaterThanOrEqual(1);
      for (const scenario of scenarios) {
        expect(Object.keys(scenario.stages).sort(), `${exam.code}/${scenario.key}`).toEqual(needed);
      }
    }
  });

  it("have unique keys and enough variety for practice", () => {
    const keys = EXAMS.flatMap((exam) => getScenarios(exam.code).map((scenario) => scenario.key));
    expect(new Set(keys).size).toBe(keys.length);
    expect(getScenarios("delf_b1").length).toBeGreaterThanOrEqual(3);
  });

  it("label every document as original practice material", () => {
    for (const exam of EXAMS) {
      for (const scenario of getScenarios(exam.code)) {
        for (const material of Object.values(scenario.stages)) {
          const documents =
            material.type === "document"
              ? [material.document]
              : material.type === "dossier"
                ? material.documents
                : [];
          for (const document of documents)
            expect(document.sourceLabel).toMatch(/^Original practice text/);
        }
      }
    }
  });

  it("picks the least-used scenario", () => {
    const [first, second] = getScenarios("delf_b1");
    expect(pickScenario("delf_b1", []).key).toBe(first!.key);
    expect(pickScenario("delf_b1", [first!.key]).key).toBe(second!.key);
  });
});

describe("helpers", () => {
  it("finds exams by level and validates codes", () => {
    expect(examForLevel("B2")?.code).toBe("delf_b2");
    expect(examForLevel("Z9")).toBeUndefined();
    expect(isExamCode("delf_b1")).toBe(true);
    expect(isExamCode("delf_z9")).toBe(false);
  });
});
