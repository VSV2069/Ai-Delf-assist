import { cefrRank, type CefrLevel } from "./cefr";
import type { MainDifficulty } from "./learning";

export interface CatalogueItem {
  id: string;
  slug: string;
  kind: "speaking_topic" | "grammar_lesson";
  level: CefrLevel;
  title: string;
  summary: string;
  estimatedMinutes: number | null;
  /** Rule keys the material teaches (lesson ruleKey or topic grammarFocus). */
  ruleKeys: readonly string[];
}

export interface Weakness {
  ruleKey: string;
  count: number;
}

export interface RecommendationInput {
  level: CefrLevel;
  mainDifficulty: MainDifficulty | null;
  weaknesses: readonly Weakness[];
  completedMaterialIds: ReadonlySet<string>;
  catalogue: readonly CatalogueItem[];
}

export interface Recommendation {
  item: CatalogueItem;
  reason: string;
}

/** Minimum occurrences before a mistake drives the recommendation. */
export const RECURRING_THRESHOLD = 2;

function bySlug(a: CatalogueItem, b: CatalogueItem) {
  return a.slug.localeCompare(b.slug);
}

/**
 * Deterministic "next best lesson" rule set:
 * 1. a grammar lesson targeting the most frequent recurring mistake;
 * 2. a grammar lesson at the learner's level when grammar is their main difficulty;
 * 3. a new speaking topic at their level;
 * 4. a speaking topic one level up;
 * 5. anything not yet completed.
 */
export function recommendNext(input: RecommendationInput): Recommendation | null {
  const available = input.catalogue
    .filter((item) => !input.completedMaterialIds.has(item.id))
    .sort(bySlug);
  const rank = cefrRank(input.level);
  const atOrBelow = (item: CatalogueItem) => cefrRank(item.level) <= rank + 1;

  const top = [...input.weaknesses].sort((a, b) => b.count - a.count)[0];
  if (top && top.count >= RECURRING_THRESHOLD) {
    const lesson = available.find(
      (item) =>
        item.kind === "grammar_lesson" && item.ruleKeys.includes(top.ruleKey) && atOrBelow(item),
    );
    if (lesson) {
      return {
        item: lesson,
        reason: `This came up ${top.count} times in your recent conversations.`,
      };
    }
  }

  if (input.mainDifficulty === "grammar") {
    const lesson = available.find(
      (item) => item.kind === "grammar_lesson" && cefrRank(item.level) <= rank,
    );
    if (lesson) return { item: lesson, reason: "Grammar is what you find hardest — start here." };
  }

  const topic = available.find(
    (item) => item.kind === "speaking_topic" && item.level === input.level,
  );
  if (topic) return { item: topic, reason: "A conversation pitched at your level." };

  const stretch = available.find(
    (item) => item.kind === "speaking_topic" && cefrRank(item.level) === rank + 1,
  );
  if (stretch)
    return { item: stretch, reason: "You’ve covered your level’s topics — time for a stretch." };

  const anything = available[0];
  return anything ? { item: anything, reason: "Keep the momentum going." } : null;
}

/** Counts mistakes per rule, most frequent first. */
export function aggregateWeaknesses(ruleKeys: readonly string[], limit = 3): Weakness[] {
  const counts = new Map<string, number>();
  for (const key of ruleKeys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts.entries()]
    .map(([ruleKey, count]) => ({ ruleKey, count }))
    .sort((a, b) => b.count - a.count || a.ruleKey.localeCompare(b.ruleKey))
    .slice(0, limit);
}
