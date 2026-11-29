import dalfC1 from "./definitions/dalf-c1.json";
import dalfC2 from "./definitions/dalf-c2.json";
import delfA1 from "./definitions/delf-a1.json";
import delfA2 from "./definitions/delf-a2.json";
import delfB1 from "./definitions/delf-b1.json";
import delfB2 from "./definitions/delf-b2.json";
import { EXAM_CODES, examDefinitionSchema, type ExamCode, type ExamDefinition } from "./schema";

/**
 * Exam formats only (safe for the browser). Scenarios — which contain the
 * examiner's hidden roles and question lists — live in `./scenarios` and are
 * imported by server and pure code only.
 */
const DEFINITIONS: Record<ExamCode, ExamDefinition> = Object.fromEntries(
  [delfA1, delfA2, delfB1, delfB2, dalfC1, dalfC2].map((raw) => {
    const exam = examDefinitionSchema.parse(raw);
    return [exam.code, exam];
  }),
) as Record<ExamCode, ExamDefinition>;

export const EXAMS: readonly ExamDefinition[] = EXAM_CODES.map((code) => DEFINITIONS[code]);

export function isExamCode(value: string): value is ExamCode {
  return (EXAM_CODES as readonly string[]).includes(value);
}

export function getExam(code: ExamCode): ExamDefinition {
  return DEFINITIONS[code];
}

export function examForLevel(level: string): ExamDefinition | undefined {
  return EXAMS.find((exam) => exam.level === level);
}

/** Total of the highest points of every criterion (null when scored by levels only). */
export function maxPoints(exam: ExamDefinition): number | null {
  if (exam.rubric.scoring !== "points") return null;
  return exam.rubric.criteria.reduce(
    (sum, criterion) => sum + (criterion.levels.at(-1)?.points ?? 0),
    0,
  );
}

export * from "./schema";
