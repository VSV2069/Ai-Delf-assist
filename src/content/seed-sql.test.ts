import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CEFR_LEVELS } from "@/domain/cefr";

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

describe("seed.sql", () => {
  it("is up to date with src/content (run `npm run db:seed:generate`)", () => {
    expect(readFileSync(SEED_PATH, "utf8")).toBe(generateSeedSql());
  });

  it("escapes single quotes in SQL literals", () => {
    expect(sqlLiteral("qu’est-ce que c'est")).toBe("'qu’est-ce que c''est'");
  });
});
