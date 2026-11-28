/**
 * Learning-profile vocabulary shared by onboarding, the database and the AI
 * conversation engine. Database enums must stay in sync with these lists.
 */

/** How the AI teacher behaves in the classroom. */
export const TEACHER_MODES = ["friendly", "strict", "examiner"] as const;
export type TeacherMode = (typeof TEACHER_MODES)[number];

export const TEACHER_MODE_INFO: Record<
  TeacherMode,
  { label: string; summary: string; correctsDuringSession: boolean }
> = {
  friendly: {
    label: "Friendly teacher",
    summary: "Patient and conversational. Corrects gently and explains as you go.",
    correctsDuringSession: true,
  },
  strict: {
    label: "Strict teacher",
    summary: "Pushes for longer answers and follow-ups. Corrections after you finish.",
    correctsDuringSession: true,
  },
  examiner: {
    label: "Official examiner",
    summary: "Neutral exam conditions. No hints and no corrections until the report.",
    correctsDuringSession: false,
  },
};

export const LEARNING_OBJECTIVES = [
  "delf_exam",
  "dalf_exam",
  "travel",
  "work",
  "study_abroad",
  "relocation",
  "personal",
] as const;
export type LearningObjective = (typeof LEARNING_OBJECTIVES)[number];

export const LEARNING_OBJECTIVE_LABELS: Record<LearningObjective, string> = {
  delf_exam: "Pass a DELF exam",
  dalf_exam: "Pass a DALF exam",
  travel: "Travel with confidence",
  work: "Use French at work",
  study_abroad: "Study in a French-speaking country",
  relocation: "Move to a French-speaking country",
  personal: "Personal enrichment",
};

export const LEARNING_INTENSITIES = ["light", "regular", "intensive"] as const;
export type LearningIntensity = (typeof LEARNING_INTENSITIES)[number];

export const LEARNING_INTENSITY_INFO: Record<
  LearningIntensity,
  { label: string; minutesPerWeek: number; description: string }
> = {
  light: {
    label: "Light",
    minutesPerWeek: 45,
    description: "About 15 minutes, three times a week",
  },
  regular: { label: "Regular", minutesPerWeek: 120, description: "About 20 minutes most days" },
  intensive: { label: "Intensive", minutesPerWeek: 300, description: "45 minutes or more daily" },
};

export const MAIN_DIFFICULTIES = [
  "speaking_fluency",
  "grammar",
  "vocabulary",
  "pronunciation",
  "listening",
  "confidence",
] as const;
export type MainDifficulty = (typeof MAIN_DIFFICULTIES)[number];

export const MAIN_DIFFICULTY_LABELS: Record<MainDifficulty, string> = {
  speaking_fluency: "Speaking without long pauses",
  grammar: "Grammar and verb tenses",
  vocabulary: "Finding the right words",
  pronunciation: "Pronunciation",
  listening: "Understanding spoken French",
  confidence: "Feeling confident when speaking",
};

export const CONVERSATION_STYLES = ["casual", "balanced", "academic"] as const;
export type ConversationStyle = (typeof CONVERSATION_STYLES)[number];

export const CONVERSATION_STYLE_LABELS: Record<ConversationStyle, string> = {
  casual: "Casual everyday conversation",
  balanced: "A balance of everyday and formal topics",
  academic: "Formal, academic and professional topics",
};

/** Language used by the teacher for explanations when the learner asks. */
export const SUPPORT_LANGUAGES = ["en", "fr"] as const;
export type SupportLanguage = (typeof SUPPORT_LANGUAGES)[number];
