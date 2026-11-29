/**
 * Tracks whether the learner used the lesson's "useful expressions" (pure).
 * Matching is deliberately forgiving: it ignores punctuation, apostrophe
 * styles, case, gender/number markers such as « (e) » and everything after
 * an ellipsis (« Ensuite, nous avons… » counts when the learner says
 * « ensuite nous avons visité… »).
 */
export interface Expression {
  fr: string;
  en: string;
}

function normalize(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/\([^)]*\)/g, "")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The part of an expression a learner must say for it to count. */
export function expressionKey(expressionFr: string): string {
  const head = expressionFr.split(/…|\.\.\.|\//)[0] ?? expressionFr;
  const words = normalize(head).split(" ").filter(Boolean);
  return words.slice(0, Math.min(words.length, 4)).join(" ");
}

export function usedExpressions(
  expressions: readonly Expression[],
  learnerTexts: readonly string[],
): Set<string> {
  const spoken = ` ${normalize(learnerTexts.join(" "))} `;
  const used = new Set<string>();
  for (const expression of expressions) {
    const key = expressionKey(expression.fr);
    if (key.length >= 3 && spoken.includes(` ${key} `)) used.add(expression.fr);
  }
  return used;
}
