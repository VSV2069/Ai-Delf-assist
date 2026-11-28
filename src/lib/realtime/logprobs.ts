import type { TokenLogprob } from "./events";

/**
 * Below this per-word probability a transcribed word is treated as "not
 * heard reliably": shown as uncertain and never reported as a learner
 * mistake. Initial value, to be calibrated on real recordings (Day 14).
 */
export const LOW_CONFIDENCE_THRESHOLD = 0.5;

export interface WordConfidence {
  text: string;
  /** Character offsets into the final transcript, or null if not located. */
  start: number | null;
  end: number | null;
  /** Lowest token probability in the word (0–1). */
  confidence: number;
}

export interface LowConfidenceSpan {
  start: number;
  end: number;
  text: string;
  confidence: number;
}

export interface TranscriptConfidence {
  /** Mean token probability (0–1). */
  average: number;
  words: WordConfidence[];
  lowConfidenceSpans: LowConfidenceSpan[];
}

const decoder = new TextDecoder("utf-8");
const WHITESPACE = /\s/;

function isWhitespaceByte(byte: number | undefined): boolean {
  return byte === 0x20 || byte === 0x0a || byte === 0x09 || byte === 0x0d;
}

/** Groups tokens into words (a token starting with whitespace starts a word). */
function groupWords(tokens: readonly TokenLogprob[]): { text: string; confidence: number }[] {
  const words: { bytes: number[]; confidence: number }[] = [];
  for (const token of tokens) {
    const probability = Math.exp(Math.min(0, token.logprob));
    const bytes = token.bytes.length > 0 ? token.bytes : [...new TextEncoder().encode(token.token)];
    const current = words.at(-1);
    if (!current || isWhitespaceByte(bytes[0])) {
      words.push({ bytes: [...bytes], confidence: probability });
    } else {
      current.bytes.push(...bytes);
      current.confidence = Math.min(current.confidence, probability);
    }
  }
  // Decoding whole words keeps multi-byte characters (é, ç, œ) intact even
  // when the tokenizer split them across tokens.
  return words
    .map((word) => ({
      text: decoder.decode(new Uint8Array(word.bytes)).trim(),
      confidence: word.confidence,
    }))
    .filter((word) => word.text.length > 0);
}

/**
 * Turns transcription logprobs into word confidences and low-confidence
 * character spans of `transcript`. Returns null when the provider sent no
 * logprobs (confidence unknown — callers must not assume it is high).
 */
export function analyzeTranscriptConfidence(
  transcript: string,
  tokens: readonly TokenLogprob[] | null | undefined,
  threshold = LOW_CONFIDENCE_THRESHOLD,
): TranscriptConfidence | null {
  if (!tokens || tokens.length === 0) return null;

  let cursor = 0;
  const words: WordConfidence[] = groupWords(tokens).map((word) => {
    const index = transcript.indexOf(word.text, cursor);
    if (index === -1) return { ...word, start: null, end: null };
    cursor = index + word.text.length;
    return { ...word, start: index, end: index + word.text.length };
  });

  const spans: LowConfidenceSpan[] = [];
  for (const word of words) {
    if (word.confidence >= threshold || word.start === null || word.end === null) continue;
    const previous = spans.at(-1);
    const gap = previous ? transcript.slice(previous.end, word.start) : null;
    if (previous && gap !== null && gap.split("").every((char) => WHITESPACE.test(char))) {
      previous.end = word.end;
      previous.text = transcript.slice(previous.start, previous.end);
      previous.confidence = Math.min(previous.confidence, word.confidence);
    } else {
      spans.push({
        start: word.start,
        end: word.end,
        text: word.text,
        confidence: word.confidence,
      });
    }
  }

  const average =
    tokens.reduce((sum, token) => sum + Math.exp(Math.min(0, token.logprob)), 0) / tokens.length;
  return { average, words, lowConfidenceSpans: spans };
}

/** True when [start, end) overlaps an uncertain span — such text is never marked as a mistake. */
export function overlapsLowConfidence(
  confidence: TranscriptConfidence | null,
  start: number,
  end: number,
): boolean {
  return (confidence?.lowConfidenceSpans ?? []).some(
    (span) => start < span.end && end > span.start,
  );
}
