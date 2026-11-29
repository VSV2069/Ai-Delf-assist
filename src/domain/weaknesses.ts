import { isLanguageRuleKey, LANGUAGE_RULES } from "./language-rules";

/**
 * Weakness tracker (pure). Groups the learner's validated mistakes by rule
 * and compares the last two weeks with the two before, so the learner can see
 * what keeps coming back and what is getting better. Mistakes only come from
 * validated reports: clearly heard words with known recognition confidence.
 */
export const WEAKNESS_WINDOW_DAYS = 14;
const DAY = 86_400_000;

export interface MistakeRecord {
  ruleKey: string;
  category: string;
  original: string;
  corrected: string;
  explanation: string;
  severity: number;
  createdAt: string;
  sessionId: string;
}

export const WEAKNESS_STATUSES = [
  "recurring",
  "new",
  "occasional",
  "improving",
  "not_recent",
] as const;
export type WeaknessStatus = (typeof WEAKNESS_STATUSES)[number];

export interface RuleWeakness {
  ruleKey: string;
  label: string;
  /** Only rules from the controlled vocabulary can drive targeted practice. */
  known: boolean;
  category: string;
  total: number;
  /** Mistakes in the last 14 days. */
  recent: number;
  /** Mistakes in the 14 days before that. */
  previous: number;
  lastSeen: string;
  status: WeaknessStatus;
  /** Most recent first, at most three. */
  examples: Pick<
    MistakeRecord,
    "original" | "corrected" | "explanation" | "createdAt" | "sessionId"
  >[];
}

export function ruleDisplayLabel(ruleKey: string): string {
  if (isLanguageRuleKey(ruleKey)) return LANGUAGE_RULES[ruleKey].label;
  const category = ruleKey.startsWith("other.") ? ruleKey.slice(6) : ruleKey;
  return `Other — ${category}`;
}

function statusOf(recent: number, previous: number, total: number): WeaknessStatus {
  if (recent === 0) return "not_recent";
  if (previous > recent) return "improving";
  if (recent >= 2) return "recurring";
  return total === 1 ? "new" : "occasional";
}

const STATUS_ORDER: Record<WeaknessStatus, number> = {
  recurring: 0,
  new: 1,
  occasional: 2,
  improving: 3,
  not_recent: 4,
};

export function trackWeaknesses(records: readonly MistakeRecord[], now: number): RuleWeakness[] {
  const window = WEAKNESS_WINDOW_DAYS * DAY;
  const groups = new Map<string, MistakeRecord[]>();
  for (const record of records) {
    const list = groups.get(record.ruleKey) ?? [];
    list.push(record);
    groups.set(record.ruleKey, list);
  }
  return [...groups.entries()]
    .map(([ruleKey, list]): RuleWeakness => {
      const sorted = [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const age = (record: MistakeRecord) => now - Date.parse(record.createdAt);
      const recent = sorted.filter((record) => age(record) < window).length;
      const previous = sorted.filter(
        (record) => age(record) >= window && age(record) < 2 * window,
      ).length;
      const seen = new Set<string>();
      const examples = sorted
        .filter((record) => {
          const key = record.original.toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 3)
        .map(({ original, corrected, explanation, createdAt, sessionId }) => ({
          original,
          corrected,
          explanation,
          createdAt,
          sessionId,
        }));
      return {
        ruleKey,
        label: ruleDisplayLabel(ruleKey),
        known: isLanguageRuleKey(ruleKey),
        category: sorted[0]!.category,
        total: sorted.length,
        recent,
        previous,
        lastSeen: sorted[0]!.createdAt,
        status: statusOf(recent, previous, sorted.length),
        examples,
      };
    })
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        b.recent - a.recent ||
        b.total - a.total ||
        a.label.localeCompare(b.label),
    );
}
