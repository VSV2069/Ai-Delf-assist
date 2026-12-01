import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { wordCount } from "@/ai/evaluation/quotes";
import { CEFR_LEVELS } from "@/domain/cefr";

import { ORIGINAL_SOURCE, spreadAnswers } from "./bank-helpers";
import { generateSeedSql, parseSeedContent, sqlLiteral } from "./seed-sql";

const SEED_PATH = path.resolve(import.meta.dirname, "../../supabase/seed.sql");

describe("seed content", () => {
  const { materials, vocabulary } = parseSeedContent();

  it("validates every material and vocabulary item against the domain schemas", () => {
    expect(materials.length).toBeGreaterThan(0);
    expect(vocabulary.length).toBeGreaterThan(0);
  });

  it("provides three speaking topics for every CEFR level", () => {
    for (const level of CEFR_LEVELS) {
      const topics = materials.filter((m) => m.kind === "speaking_topic" && m.level === level);
      expect(topics, `speaking topics for ${level}`).toHaveLength(3);
    }
  });

  it("has unique slugs and unique catalogue entries", () => {
    const slugs = materials.map((m) => m.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    // Titles label links and admin switches: duplicates would be ambiguous.
    const titles = materials.map((m) => m.title.toLowerCase());
    expect(titles.filter((title, index) => titles.indexOf(title) !== index)).toEqual([]);
    const keys = vocabulary.map((v) => `${v.lemma.toLowerCase()}|${v.partOfSpeech}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("prefixes slugs with their level", () => {
    for (const material of materials) {
      expect(material.slug.startsWith(material.level.toLowerCase() + "-")).toBe(true);
    }
  });

  it("keeps multiple-choice answers inside the options", () => {
    for (const material of materials) {
      if (material.content.type !== "grammar_lesson") continue;
      for (const exercise of material.content.exercises) {
        if (exercise.type === "multiple_choice") {
          expect(exercise.options[exercise.answerIndex]).toBeDefined();
        }
      }
    }
  });
});

describe("practice test banks", () => {
  const { materials } = parseSeedContent();
  const ofKind = (kind: string) => materials.filter((m) => m.kind === kind);

  it("offers 50 tests each for reading, listening and writing, at every level", () => {
    for (const kind of ["reading", "listening", "writing"]) {
      const items = ofKind(kind);
      expect(items, kind).toHaveLength(50);
      for (const level of CEFR_LEVELS) {
        expect(
          items.filter((m) => m.level === level).length,
          `${kind} ${level}`,
        ).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("labels every text as original practice material", () => {
    for (const material of materials) {
      if (material.content.type === "reading" || material.content.type === "listening") {
        expect(material.content.sourceLabel).toBe(ORIGINAL_SOURCE);
      }
    }
  });

  it("spreads the right answers over the option positions", () => {
    const positions = [0, 0, 0, 0, 0];
    let total = 0;
    for (const material of materials) {
      const { content } = material;
      if (content.type !== "reading" && content.type !== "listening") continue;
      for (const question of content.questions) {
        expect(question.options[question.answerIndex]).toBeDefined();
        expect(new Set(question.options).size, question.promptFr).toBe(question.options.length);
        positions[question.answerIndex]! += 1;
        total += 1;
      }
    }
    // No position is a giveaway: none holds more than 40 % of the answers.
    expect(Math.max(...positions) / total).toBeLessThan(0.4);
  });

  it("keeps every writing model answer inside its own word range", () => {
    for (const material of ofKind("writing")) {
      if (material.content.type !== "writing") continue;
      expect(material.content.modelAnswerFr, material.slug).toBeDefined();
      const words = wordCount(material.content.modelAnswerFr ?? "");
      expect(words, material.slug).toBeGreaterThanOrEqual(material.content.minWords);
      expect(words, material.slug).toBeLessThanOrEqual(material.content.maxWords);
    }
  });
});

describe("spreadAnswers", () => {
  it("moves the right answer without changing the options' cyclic order", () => {
    const question = {
      promptFr: "Q ?",
      options: ["a", "b", "c"],
      answerIndex: 0,
      explanationEn: "Because.",
    };
    const spread = spreadAnswers("a1-test", [question, question, question, question]);
    for (const moved of spread) {
      expect(moved.options[moved.answerIndex]).toBe("a");
      const start = moved.options.indexOf("a");
      expect([0, 1, 2].map((i) => moved.options[(start + i) % 3])).toEqual(["a", "b", "c"]);
    }
    expect(spreadAnswers("a1-test", [question])).toEqual(spreadAnswers("a1-test", [question]));
  });
});

describe("seed.sql", () => {
  it("is up to date with src/content (run `npm run db:seed:generate`)", () => {
    expect(readFileSync(SEED_PATH, "utf8")).toBe(generateSeedSql());
  });

  it("escapes single quotes in SQL literals", () => {
    expect(sqlLiteral("qu’est-ce que c'est")).toBe("'qu’est-ce que c''est'");
  });
});
