import {
  learningMaterialSeedSchema,
  vocabularySeedSchema,
  type LearningMaterialSeed,
  type VocabularySeed,
} from "@/domain/materials";

import { GRAMMAR_LESSONS } from "./grammar-lessons";
import { LISTENING } from "./listening";
import { PRONUNCIATION } from "./pronunciation";
import { READING } from "./reading";
import { SPEAKING_TOPICS } from "./speaking-topics";
import { VOCABULARY } from "./vocabulary";
import { WRITING } from "./writing";

/** Every catalogue material, in seed order. */
export const ALL_MATERIALS: readonly LearningMaterialSeed[] = [
  ...SPEAKING_TOPICS,
  ...GRAMMAR_LESSONS,
  ...LISTENING,
  ...READING,
  ...WRITING,
  ...PRONUNCIATION,
];

/** Single-quoted SQL literal with quotes escaped (standard_conforming_strings). */
export function sqlLiteral(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function sqlTextArray(values: readonly string[]): string {
  return values.length === 0
    ? "'{}'::text[]"
    : `array[${values.map(sqlLiteral).join(", ")}]::text[]`;
}

function sqlNullable(value: string | undefined): string {
  return value === undefined ? "null" : sqlLiteral(value);
}

export function parseSeedContent(
  materials: readonly LearningMaterialSeed[] = ALL_MATERIALS,
  vocabulary: readonly VocabularySeed[] = VOCABULARY,
) {
  return {
    materials: materials.map((material) => learningMaterialSeedSchema.parse(material)),
    vocabulary: vocabulary.map((item) => vocabularySeedSchema.parse(item)),
  };
}

/**
 * Builds supabase/seed.sql from the typed content in src/content.
 * Idempotent: re-running the seed updates catalogue rows in place.
 * Regenerate with `npm run db:seed:generate`.
 */
export function generateSeedSql(): string {
  const { materials, vocabulary } = parseSeedContent();

  const materialRows = materials.map(
    (m) =>
      `  (${[
        sqlLiteral(m.slug),
        sqlLiteral(m.kind),
        sqlLiteral(m.level),
        sqlLiteral(m.title),
        sqlLiteral(m.summary),
        `${sqlLiteral(JSON.stringify(m.content))}::jsonb`,
        sqlTextArray(m.tags),
        String(m.estimatedMinutes),
        "true",
      ].join(", ")})`,
  );

  const vocabularyRows = vocabulary.map(
    (v) =>
      `  (${[
        sqlLiteral(v.lemma),
        sqlLiteral(v.partOfSpeech),
        sqlLiteral(v.level),
        sqlNullable(v.gender),
        sqlLiteral(v.translationEn),
        sqlLiteral(v.exampleFr),
        sqlLiteral(v.exampleEn),
        sqlTextArray(v.tags),
      ].join(", ")})`,
  );

  return `-- ─────────────────────────────────────────────────────────────────────────────
-- GENERATED FILE — do not edit by hand.
-- Source: src/content/*.ts (validated by src/domain/materials.ts)
-- Regenerate: npm run db:seed:generate
-- ─────────────────────────────────────────────────────────────────────────────

-- Learning materials (${materials.length})
insert into public.learning_materials
  (slug, kind, level, title, summary, content, tags, estimated_minutes, is_published)
values
${materialRows.join(",\n")}
on conflict (slug) do update set
  kind = excluded.kind,
  level = excluded.level,
  title = excluded.title,
  summary = excluded.summary,
  content = excluded.content,
  tags = excluded.tags,
  estimated_minutes = excluded.estimated_minutes,
  is_published = excluded.is_published,
  version = public.learning_materials.version + 1;

-- Vocabulary catalogue (${vocabulary.length})
insert into public.vocabulary_items
  (lemma, part_of_speech, level, gender, translation_en, example_fr, example_en, tags)
values
${vocabularyRows.join(",\n")}
on conflict (lower(lemma), part_of_speech) where created_by is null do update set
  level = excluded.level,
  gender = excluded.gender,
  translation_en = excluded.translation_en,
  example_fr = excluded.example_fr,
  example_en = excluded.example_en,
  tags = excluded.tags;
`;
}
