/** Control characters, C1 controls and Unicode line/paragraph separators. */
const CONTROL_CHARACTERS = new RegExp("[\\u0000-\\u001f\\u007f-\\u009f\\u2028\\u2029]", "g");

/** Characters that could change the structure of a prompt (quotes, markup). */
const STRUCTURAL_CHARACTERS = /[`"«»<>{}[\]#*_|\\]/g;

/**
 * Learner-provided text (names, custom topics) is inserted into the teacher's
 * instructions as quoted data. Remove anything that could change the
 * structure of the prompt: control characters, line breaks, quotes and
 * markdown/markup characters, then cap the length.
 */
export function sanitizeForPrompt(
  value: string | null | undefined,
  maxLength: number,
): string | null {
  if (!value) return null;
  const cleaned = value
    .normalize("NFKC")
    .replace(CONTROL_CHARACTERS, " ")
    .replace(STRUCTURAL_CHARACTERS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

/** First name only, for greetings. */
export function firstNameForPrompt(displayName: string | null | undefined): string | null {
  const name = sanitizeForPrompt(displayName, 40);
  return name ? (name.split(" ")[0] ?? null) : null;
}
