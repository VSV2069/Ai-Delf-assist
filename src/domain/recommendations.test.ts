import { describe, expect, it } from "vitest";

import { aggregateWeaknesses, recommendNext, type CatalogueItem } from "./recommendations";

const item = (
  overrides: Partial<CatalogueItem> & Pick<CatalogueItem, "id" | "slug" | "kind" | "level">,
): CatalogueItem => ({
  title: overrides.slug,
  summary: "",
  estimatedMinutes: 10,
  ruleKeys: [],
  ...overrides,
});

const catalogue: CatalogueItem[] = [
  item({
    id: "t-a2-1",
    slug: "a2-mon-week-end",
    kind: "speaking_topic",
    level: "A2",
    ruleKeys: ["passe_compose.auxiliary_etre"],
  }),
  item({ id: "t-a2-2", slug: "a2-au-marche", kind: "speaking_topic", level: "A2" }),
  item({ id: "t-b1-1", slug: "b1-souvenirs", kind: "speaking_topic", level: "B1" }),
  item({
    id: "g-a2-pc",
    slug: "a2-passe-compose",
    kind: "grammar_lesson",
    level: "A2",
    ruleKeys: ["passe_compose.auxiliary_etre"],
  }),
  item({
    id: "g-a2-art",
    slug: "a2-articles",
    kind: "grammar_lesson",
    level: "A2",
    ruleKeys: ["articles.partitive"],
  }),
  item({
    id: "g-b2-subj",
    slug: "b2-subjonctif",
    kind: "grammar_lesson",
    level: "B2",
    ruleKeys: ["subjunctive.after_expressions"],
  }),
];

const base = {
  level: "A2" as const,
  mainDifficulty: null,
  weaknesses: [],
  completedMaterialIds: new Set<string>(),
  catalogue,
};

describe("recommendNext", () => {
  it("targets a recurring mistake first", () => {
    const result = recommendNext({
      ...base,
      weaknesses: [{ ruleKey: "passe_compose.auxiliary_etre", count: 4 }],
    });
    expect(result?.item.id).toBe("g-a2-pc");
    expect(result?.reason).toMatch(/4 times/);
  });

  it("ignores one-off mistakes", () => {
    const result = recommendNext({
      ...base,
      weaknesses: [{ ruleKey: "articles.partitive", count: 1 }],
    });
    expect(result?.item.kind).toBe("speaking_topic");
  });

  it("never recommends a lesson far above the learner's level for a mistake", () => {
    const result = recommendNext({
      ...base,
      weaknesses: [{ ruleKey: "subjunctive.after_expressions", count: 5 }],
    });
    expect(result?.item.id).not.toBe("g-b2-subj");
  });

  it("starts with grammar when grammar is the main difficulty", () => {
    expect(recommendNext({ ...base, mainDifficulty: "grammar" })?.item.id).toBe("g-a2-art");
  });

  it("offers a speaking topic at the learner's level by default", () => {
    expect(recommendNext(base)?.item.id).toBe("t-a2-2");
  });

  it("stretches to the next level once the level's topics are done", () => {
    const result = recommendNext({ ...base, completedMaterialIds: new Set(["t-a2-1", "t-a2-2"]) });
    expect(result?.item.id).toBe("t-b1-1");
  });

  it("returns null when everything is done", () => {
    expect(
      recommendNext({ ...base, completedMaterialIds: new Set(catalogue.map((c) => c.id)) }),
    ).toBeNull();
  });
});

describe("aggregateWeaknesses", () => {
  it("counts and ranks rule keys", () => {
    expect(aggregateWeaknesses(["a", "b", "a", "c", "a", "b"], 2)).toEqual([
      { ruleKey: "a", count: 3 },
      { ruleKey: "b", count: 2 },
    ]);
  });
});
