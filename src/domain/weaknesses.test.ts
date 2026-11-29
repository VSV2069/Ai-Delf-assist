import { describe, expect, it } from "vitest";

import { ruleDisplayLabel, trackWeaknesses, type MistakeRecord } from "./weaknesses";

const NOW = Date.parse("2026-11-29T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

/** Synthetic mistakes written for these tests. */
function mistake(ruleKey: string, days: number, original = `x${days}`): MistakeRecord {
  return {
    ruleKey,
    category: "conjugation",
    original,
    corrected: `${original}!`,
    explanation: "Because.",
    severity: 2,
    createdAt: daysAgo(days),
    sessionId: `s-${days}`,
  };
}

describe("trackWeaknesses", () => {
  it("classifies rules by what happened in the last two weeks versus the two before", () => {
    const result = trackWeaknesses(
      [
        // recurring: 3 recent
        mistake("passe_compose.auxiliary_etre", 1, "j’ai resté"),
        mistake("passe_compose.auxiliary_etre", 3, "j’ai allé"),
        mistake("passe_compose.auxiliary_etre", 5, "j’ai resté"),
        // improving: 1 recent, 3 before
        mistake("articles.partitive", 2),
        mistake("articles.partitive", 16),
        mistake("articles.partitive", 18),
        mistake("articles.partitive", 20),
        // new: a single recent one
        mistake("negation.ne_pas", 4),
        // not seen recently
        mistake("gender.nouns", 40),
        // unknown key from a report ("other.<category>")
        mistake("other.vocabulary", 6),
        mistake("other.vocabulary", 25),
      ],
      NOW,
    );
    expect(result.map((item) => [item.ruleKey, item.status, item.recent, item.previous])).toEqual([
      ["passe_compose.auxiliary_etre", "recurring", 3, 0],
      ["negation.ne_pas", "new", 1, 0],
      ["other.vocabulary", "occasional", 1, 1],
      ["articles.partitive", "improving", 1, 3],
      ["gender.nouns", "not_recent", 0, 0],
    ]);
    const top = result[0]!;
    expect(top).toMatchObject({ label: "Passé composé — être or avoir", known: true, total: 3 });
    // Examples: newest first, the same wording only once.
    expect(top.examples.map((example) => example.original)).toEqual(["j’ai resté", "j’ai allé"]);
    expect(top.lastSeen).toBe(daysAgo(1));
    expect(result.find((item) => item.ruleKey === "other.vocabulary")).toMatchObject({
      known: false,
      label: "Other — vocabulary",
    });
  });

  it("is empty without mistakes", () => {
    expect(trackWeaknesses([], NOW)).toEqual([]);
  });

  it("labels rules from the controlled vocabulary", () => {
    expect(ruleDisplayLabel("negation.ne_pas")).toBe("Negation ne … pas");
    expect(ruleDisplayLabel("other.register")).toBe("Other — register");
  });
});
