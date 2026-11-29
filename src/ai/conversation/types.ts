import type { CefrLevel } from "@/domain/cefr";
import type {
  ConversationStyle,
  LearningObjective,
  MainDifficulty,
  SupportLanguage,
  TeacherMode,
} from "@/domain/learning";

/** Everything the teacher needs to know about the learner and the session. */
export interface ConversationContext {
  learner: {
    /** Untrusted (user-provided); always sanitised before use. */
    displayName: string | null;
    level: CefrLevel;
    targetLevel: CefrLevel;
    objective: LearningObjective | null;
    mainDifficulty: MainDifficulty | null;
    supportLanguage: SupportLanguage;
  };
  mode: TeacherMode;
  style: ConversationStyle;
  activity: ActivityBrief;
  memory: {
    /** Most frequent recent mistakes (rule labels), newest data first. */
    recurringIssues: readonly { label: string; count: number }[];
    /** Our own summary of the previous session (AI-generated, server-stored). */
    lastSessionSummary: string | null;
  };
  timing: { plannedMinutes: number };
  /** Learner preference multiplier, 0.5–1.5. */
  speechSpeed: number;
  pauses: { nudgeSeconds: number; helpSeconds: number };
}

export type ActivityBrief =
  | {
      kind: "topic";
      title: string;
      briefEn: string;
      openingQuestionFr: string;
      followUpQuestionsFr: readonly string[];
      objectivesEn: readonly string[];
      usefulExpressions: readonly { fr: string; en: string }[];
      grammarFocusLabels: readonly string[];
    }
  | {
      kind: "grammar_focus";
      title: string;
      ruleLabel: string;
      explanationEn: string;
      examples: readonly { fr: string; en: string }[];
    }
  | { kind: "free_practice"; topicHint: string | null }
  /** Targeted practice of one rule from the learner's mistakes (controlled vocabulary). */
  | { kind: "rule_practice"; ruleLabel: string; ruleLevel: CefrLevel }
  | { kind: "placement" };

/** Provider-independent plan for one realtime session. */
export interface SessionPlan {
  instructions: string;
  /** Final teacher speaking speed (profile × preference), clamped 0.5–1.5. */
  speechSpeed: number;
  language: "fr";
  turnDetection: { type: "semantic"; eagerness: "low" | "medium" };
  pauses: { nudgeSeconds: number; helpSeconds: number };
  /** Words that help speech recognition (topic vocabulary). */
  transcriptionKeywords: string[];
  /** Short engine version, stored with sessions and reports. */
  engineVersion: string;
}
