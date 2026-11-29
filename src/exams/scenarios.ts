import c1Scenarios from "./scenarios/dalf-c1.json";
import c2Scenarios from "./scenarios/dalf-c2.json";
import a1Scenarios from "./scenarios/delf-a1.json";
import a2Scenarios from "./scenarios/delf-a2.json";
import b1Scenarios from "./scenarios/delf-b1.json";
import b2Scenarios from "./scenarios/delf-b2.json";
import { scenarioFileSchema, type ExamCode, type ExamScenario } from "./schema";

/** Practice scenarios (server and pure code only: they include examiner-only material). */
const SCENARIOS: Record<ExamCode, ExamScenario[]> = Object.fromEntries(
  [a1Scenarios, a2Scenarios, b1Scenarios, b2Scenarios, c1Scenarios, c2Scenarios].map((raw) => {
    const file = scenarioFileSchema.parse(raw);
    return [file.code, file.scenarios];
  }),
) as Record<ExamCode, ExamScenario[]>;

export function getScenarios(code: ExamCode): readonly ExamScenario[] {
  return SCENARIOS[code];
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
