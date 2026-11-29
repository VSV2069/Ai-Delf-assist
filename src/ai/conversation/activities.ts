import { LANGUAGE_RULES, isLanguageRuleKey, type LanguageRuleKey } from "@/domain/language-rules";
import type { GrammarLessonContent, SpeakingTopicContent } from "@/domain/materials";

import { sanitizeForPrompt } from "./sanitize";
import type { ActivityBrief } from "./types";

/** Speaking topic from the catalogue (trusted, seeded content). */
export function topicActivity(title: string, content: SpeakingTopicContent): ActivityBrief {
  return {
    kind: "topic",
    title,
    briefEn: content.briefEn,
    openingQuestionFr: content.openingQuestionFr,
    followUpQuestionsFr: content.followUpQuestionsFr,
    objectivesEn: content.objectivesEn,
    usefulExpressions: content.usefulExpressions,
    grammarFocusLabels: content.grammarFocus
      .filter(isLanguageRuleKey)
      .map((key) => LANGUAGE_RULES[key].label),
  };
}

/** Conversation designed to make the learner use one grammar point (catalogue lesson). */
export function grammarFocusActivity(title: string, content: GrammarLessonContent): ActivityBrief {
  return {
    kind: "grammar_focus",
    title,
    ruleLabel: isLanguageRuleKey(content.ruleKey)
      ? LANGUAGE_RULES[content.ruleKey].label
      : content.ruleKey,
    explanationEn: content.explanationEn,
    examples: content.examples.slice(0, 3),
  };
}

/** Open conversation, optionally on a topic the learner typed (untrusted). */
export function freePracticeActivity(topicHint?: string | null): ActivityBrief {
  return { kind: "free_practice", topicHint: sanitizeForPrompt(topicHint, 120) };
}

/** Targeted practice of a rule key from the controlled vocabulary (never free text). */
export function rulePracticeActivity(ruleKey: LanguageRuleKey): ActivityBrief {
  const rule = LANGUAGE_RULES[ruleKey];
  return { kind: "rule_practice", ruleLabel: rule.label, ruleLevel: rule.level };
}

export function placementActivity(): ActivityBrief {
  return { kind: "placement" };
}
