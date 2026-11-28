import type { CefrLevel } from "./cefr";

/**
 * Controlled vocabulary of language rules. Detected mistakes
 * (`grammar_errors.rule_key`), grammar lessons and the weakness tracker all
 * reference these keys, so recurring problems can be aggregated reliably.
 * Keys must match the database check `^[a-z0-9_]+(\.[a-z0-9_]+)*$`.
 */
export type LanguageRuleCategory =
  "grammar" | "conjugation" | "agreement" | "syntax" | "vocabulary" | "register" | "pronunciation";

export interface LanguageRule {
  label: string;
  level: CefrLevel;
  category: LanguageRuleCategory;
}

export const LANGUAGE_RULES = {
  "gender.nouns": { label: "Noun gender", level: "A1", category: "agreement" },
  "adjectives.agreement": { label: "Adjective agreement", level: "A1", category: "agreement" },
  "adjectives.position": { label: "Adjective position", level: "A2", category: "syntax" },
  "articles.contracted": {
    label: "Contracted articles (au, du…)",
    level: "A1",
    category: "grammar",
  },
  "articles.partitive": {
    label: "Partitive articles (du, de la…)",
    level: "A2",
    category: "grammar",
  },
  "present.irregular_verbs": {
    label: "Irregular verbs in the present",
    level: "A1",
    category: "conjugation",
  },
  "negation.ne_pas": { label: "Negation ne … pas", level: "A1", category: "syntax" },
  "negation.de_after_negation": {
    label: "“de” after a negation",
    level: "A2",
    category: "grammar",
  },
  "prepositions.places": {
    label: "Prepositions with places (à, en, au)",
    level: "A2",
    category: "grammar",
  },
  "passe_compose.auxiliary_etre": {
    label: "Passé composé — être or avoir",
    level: "A2",
    category: "conjugation",
  },
  "passe_compose.participle_agreement": {
    label: "Past participle agreement",
    level: "B1",
    category: "agreement",
  },
  "future.futur_simple": { label: "Futur simple", level: "A2", category: "conjugation" },
  imparfait_vs_passe_compose: {
    label: "Imparfait vs passé composé",
    level: "B1",
    category: "conjugation",
  },
  "pronouns.object": { label: "Object pronouns (le, lui, leur…)", level: "B1", category: "syntax" },
  "pronouns.y_en": { label: "Pronouns y and en", level: "B1", category: "syntax" },
  "pronouns.relative": {
    label: "Relative pronouns (qui, que, où, dont)",
    level: "B1",
    category: "syntax",
  },
  "conditional.si_clauses": {
    label: "Si clauses and the conditional",
    level: "B1",
    category: "conjugation",
  },
  "subjunctive.after_expressions": {
    label: "Subjunctive after expressions",
    level: "B2",
    category: "conjugation",
  },
  "connectors.argumentation": {
    label: "Connectors for arguing",
    level: "B2",
    category: "vocabulary",
  },
  "register.tu_vous": { label: "Register: tu or vous", level: "A2", category: "register" },
  "vocabulary.false_friends": { label: "False friends", level: "B1", category: "vocabulary" },
  "concordance.des_temps": { label: "Sequence of tenses", level: "C1", category: "conjugation" },
} as const satisfies Record<string, LanguageRule>;

export type LanguageRuleKey = keyof typeof LANGUAGE_RULES;

export const LANGUAGE_RULE_KEYS = Object.keys(LANGUAGE_RULES) as LanguageRuleKey[];

export function isLanguageRuleKey(value: string): value is LanguageRuleKey {
  return Object.hasOwn(LANGUAGE_RULES, value);
}
