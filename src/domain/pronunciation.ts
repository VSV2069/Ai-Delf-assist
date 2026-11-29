/** Sound focuses shared by pronunciation practice and the teacher's impressions. */
export const PRONUNCIATION_FOCUS = [
  "nasal_vowels",
  "u_ou",
  "r",
  "e_sounds",
  "liaison",
  "silent_letters",
  "rhythm_intonation",
  "other",
] as const;
export type PronunciationFocus = (typeof PRONUNCIATION_FOCUS)[number];

export const PRONUNCIATION_FOCUS_LABELS: Record<PronunciationFocus, string> = {
  nasal_vowels: "Nasal vowels (an, on, in)",
  u_ou: "u / ou",
  r: "The French r",
  e_sounds: "é, è and e",
  liaison: "Liaison",
  silent_letters: "Silent letters",
  rhythm_intonation: "Rhythm and intonation",
  other: "Other",
};
