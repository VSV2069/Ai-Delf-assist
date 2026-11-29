/**
 * Answer checking for self-study exercises (pure). Typed answers forgive
 * typography (apostrophes, capitals, spaces, final punctuation) but not
 * accents or letters: in French those are often the very point of the exercise.
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*[.!?;,]+$/u, "")
    .toLocaleLowerCase("fr");
}

export function isCorrectTypedAnswer(
  input: string,
  answer: string,
  accepted: readonly string[] = [],
): boolean {
  const given = normalizeAnswer(input);
  if (!given) return false;
  return [answer, ...accepted].some((candidate) => normalizeAnswer(candidate) === given);
}

export function scoreLabel(correct: number, total: number): string {
  return `${correct} / ${total} correct`;
}
