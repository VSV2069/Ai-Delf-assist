/**
 * Transcript quote helpers (pure), shared by the learning-feedback and exam
 * evaluators: every quote an AI evaluator returns is checked against what the
 * learner actually said, and text the speech recogniser was unsure about
 * (low-confidence spans, shown to the model inside ⟦ ⟧) never counts.
 */
export interface QuotableTurn {
  role: "learner" | "teacher";
  text: string;
  /**
   * Character spans the speech recogniser was unsure about (learner turns).
   * `[]` = confidence known, nothing unclear. `null`/absent = confidence
   * unknown (no logprobs): such a turn is never used to report a mistake.
   */
  lowConfidenceSpans?: readonly { start: number; end: number }[] | null;
}

export const UNCLEAR_OPEN = "⟦";
export const UNCLEAR_CLOSE = "⟧";

/** Typography-insensitive form used to match quotes against the transcript. */
export function normalizeForMatch(text: string): string {
  return text
    .normalize("NFC")
    .replace(/[⟦⟧]/g, "")
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/[«»“”"]/g, "")
    .replace(/[  \s]+/g, " ")
    .trim()
    .toLowerCase();
}

export function clip(text: string, max: number): string {
  const trimmed = text.replace(/\s+/g, " ").trim();
  return trimmed.length > max ? `${trimmed.slice(0, max - 1).trimEnd()}…` : trimmed;
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** The turn's text with unclear spans wrapped in ⟦ ⟧ for the model. */
export function withUnclearMarkers(turn: QuotableTurn): string {
  const spans = [...(turn.lowConfidenceSpans ?? [])].sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = 0;
  for (const span of spans) {
    const start = Math.max(cursor, Math.min(span.start, turn.text.length));
    const end = Math.min(Math.max(span.end, start), turn.text.length);
    out += turn.text.slice(cursor, start);
    if (end > start) out += `${UNCLEAR_OPEN}${turn.text.slice(start, end)}${UNCLEAR_CLOSE}`;
    cursor = end;
  }
  return out + turn.text.slice(cursor);
}

export interface LearnerText {
  normalized: string;
  /** Normalised unclear fragments of this turn. */
  unclear: string[];
  /** False when the recogniser gave no confidence for this turn. */
  confidenceKnown: boolean;
}

export function learnerTexts(turns: readonly QuotableTurn[]): LearnerText[] {
  return turns
    .filter((turn) => turn.role === "learner")
    .map((turn) => ({
      normalized: normalizeForMatch(turn.text),
      unclear: (turn.lowConfidenceSpans ?? [])
        .map((span) => normalizeForMatch(turn.text.slice(span.start, span.end)))
        .filter(Boolean),
      confidenceKnown: Array.isArray(turn.lowConfidenceSpans),
    }));
}

export function isLearnerQuote(quote: string, texts: readonly LearnerText[]): boolean {
  const normalized = normalizeForMatch(quote);
  return normalized.length >= 2 && texts.some((text) => text.normalized.includes(normalized));
}

function touchesUnclear(normalized: string, text: LearnerText): boolean {
  return text.unclear.some(
    (fragment) => normalized.includes(fragment) || fragment.includes(normalized),
  );
}

/**
 * True when the quote appears in a learner turn and touches no fragment the
 * recogniser flagged as unclear. Good enough for evidence (what was said).
 */
export function isClearlyHeard(quote: string, texts: readonly LearnerText[]): boolean {
  const normalized = normalizeForMatch(quote);
  return (
    normalized.length >= 2 &&
    texts.some((text) => text.normalized.includes(normalized) && !touchesUnclear(normalized, text))
  );
}

/**
 * Stricter, for reporting a mistake: clearly heard *in a turn whose
 * recognition confidence is known*. Turns without logprobs never count.
 */
export function isSafeToCorrect(quote: string, texts: readonly LearnerText[]): boolean {
  const normalized = normalizeForMatch(quote);
  return (
    normalized.length >= 2 &&
    texts.some(
      (text) =>
        text.confidenceKnown &&
        text.normalized.includes(normalized) &&
        !touchesUnclear(normalized, text),
    )
  );
}
