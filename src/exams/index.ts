import dalfC1 from "./definitions/dalf-c1.json";
import dalfC2 from "./definitions/dalf-c2.json";
import delfA1 from "./definitions/delf-a1.json";
import delfA2 from "./definitions/delf-a2.json";
import delfB1 from "./definitions/delf-b1.json";
import delfB2 from "./definitions/delf-b2.json";
import c1Scenarios from "./scenarios/dalf-c1.json";
import c2Scenarios from "./scenarios/dalf-c2.json";
import a1Scenarios from "./scenarios/delf-a1.json";
import a2Scenarios from "./scenarios/delf-a2.json";
import b1Scenarios from "./scenarios/delf-b1.json";
import b2Scenarios from "./scenarios/delf-b2.json";
import {
  EXAM_CODES,
  examDefinitionSchema,
  scenarioFileSchema,
  type ExamCode,
  type ExamDefinition,
  type ExamScenario,
} from "./schema";

export * from "./schema";

/** Validated at module load: an invalid definition fails tests and the build. */
const DEFINITIONS: Record<ExamCode, ExamDefinition> = Object.fromEntries(
  [delfA1, delfA2, delfB1, delfB2, dalfC1, dalfC2].map((raw) => {
    const exam = examDefinitionSchema.parse(raw);
    return [exam.code, exam];
  }),
) as Record<ExamCode, ExamDefinition>;

const SCENARIOS: Record<ExamCode, ExamScenario[]> = Object.fromEntries(
  [a1Scenarios, a2Scenarios, b1Scenarios, b2Scenarios, c1Scenarios, c2Scenarios].map((raw) => {
    const file = scenarioFileSchema.parse(raw);
    return [file.code, file.scenarios];
  }),
) as Record<ExamCode, ExamScenario[]>;

export const EXAMS: readonly ExamDefinition[] = EXAM_CODES.map((code) => DEFINITIONS[code]);

export function isExamCode(value: string): value is ExamCode {
  return (EXAM_CODES as readonly string[]).includes(value);
}

export function getExam(code: ExamCode): ExamDefinition {
  return DEFINITIONS[code];
}

export function getScenarios(code: ExamCode): readonly ExamScenario[] {
  return SCENARIOS[code];
}

export function examForLevel(level: string): ExamDefinition | undefined {
  return EXAMS.find((exam) => exam.level === level);
}

/**
 * Picks a scenario the learner has not done yet when possible (least used
 * first, then catalogue order) so repeated attempts vary.
 */
export function pickScenario(code: ExamCode, usedKeys: readonly string[]): ExamScenario {
  const scenarios = SCENARIOS[code];
  const uses = new Map<string, number>();
  for (const key of usedKeys) uses.set(key, (uses.get(key) ?? 0) + 1);
  return [...scenarios].sort((a, b) => (uses.get(a.key) ?? 0) - (uses.get(b.key) ?? 0))[0]!;
}

/** Total of the highest points of every criterion (null when scored by levels only). */
export function maxPoints(exam: ExamDefinition): number | null {
  if (exam.rubric.scoring !== "points") return null;
  return exam.rubric.criteria.reduce(
    (sum, criterion) => sum + (criterion.levels.at(-1)?.points ?? 0),
    0,
  );
}
