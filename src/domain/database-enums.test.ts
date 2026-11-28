import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { CEFR_LEVELS } from "./cefr";
import {
  CONVERSATION_STYLES,
  LEARNING_INTENSITIES,
  LEARNING_OBJECTIVES,
  MAIN_DIFFICULTIES,
  TEACHER_MODES,
} from "./learning";
import { LANGUAGE_RULE_KEYS } from "./language-rules";

const MIGRATION = readFileSync(
  path.resolve(import.meta.dirname, "../../supabase/migrations/20261128100000_initial_schema.sql"),
  "utf8",
);

function enumLabels(name: string): string[] {
  const match = MIGRATION.match(
    new RegExp(`create type public\\.${name} as enum \\(([^)]*)\\)`, "m"),
  );
  if (!match?.[1]) throw new Error(`enum ${name} not found in migration`);
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]!);
}

describe("database enums mirror src/domain", () => {
  it.each([
    ["cefr_level", CEFR_LEVELS],
    ["teacher_mode", TEACHER_MODES],
    ["learning_objective", LEARNING_OBJECTIVES],
    ["learning_intensity", LEARNING_INTENSITIES],
    ["main_difficulty", MAIN_DIFFICULTIES],
    ["conversation_style", CONVERSATION_STYLES],
  ] as const)("%s", (name, values) => {
    expect(enumLabels(name)).toEqual([...values]);
  });

  it("language rule keys satisfy the grammar_errors.rule_key check", () => {
    for (const key of LANGUAGE_RULE_KEYS) {
      expect(key).toMatch(/^[a-z0-9_]+(\.[a-z0-9_]+)*$/);
      expect(key.length).toBeLessThanOrEqual(120);
    }
  });
});
