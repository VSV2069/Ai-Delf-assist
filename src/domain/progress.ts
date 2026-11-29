/**
 * Progress aggregation (pure). Everything here is computed from stored data
 * only — speech analytics measured on the learner's device, validated
 * reports and validated mistakes. Weeks are Monday-based in UTC.
 */
const DAY = 86_400_000;

export interface SessionPoint {
  sessionId: string;
  /** When the session started (ISO). */
  date: string;
  studentSpeakingMs: number;
  teacherSpeakingMs: number;
  wordsPerMinute: number | null;
  avgResponseLatencyMs: number | null;
  longPauseCount: number;
}

export interface WeekBucket {
  /** Monday of the week, ISO date (yyyy-mm-dd, UTC). */
  weekStart: string;
  value: number;
}

export function weekStartOf(time: number): number {
  const date = new Date(time);
  const day = (date.getUTCDay() + 6) % 7; // Monday = 0
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - day * DAY;
}

function emptyWeeks(now: number, weeks: number): Map<number, number> {
  const current = weekStartOf(now);
  const buckets = new Map<number, number>();
  for (let index = weeks - 1; index >= 0; index--) buckets.set(current - index * 7 * DAY, 0);
  return buckets;
}

function toBuckets(map: Map<number, number>): WeekBucket[] {
  return [...map.entries()].map(([start, value]) => ({
    weekStart: new Date(start).toISOString().slice(0, 10),
    value,
  }));
}

/** Minutes the learner spoke, per week (oldest first, empty weeks included). */
export function weeklySpeakingMinutes(
  points: readonly SessionPoint[],
  now: number,
  weeks = 8,
): WeekBucket[] {
  const buckets = emptyWeeks(now, weeks);
  for (const point of points) {
    const week = weekStartOf(Date.parse(point.date));
    if (buckets.has(week)) buckets.set(week, buckets.get(week)! + point.studentSpeakingMs);
  }
  return toBuckets(buckets).map((bucket) => ({
    ...bucket,
    value: Math.round((bucket.value / 60_000) * 10) / 10,
  }));
}

/** Count of dated events per week (e.g. mistakes), oldest first. */
export function weeklyCounts(dates: readonly string[], now: number, weeks = 8): WeekBucket[] {
  const buckets = emptyWeeks(now, weeks);
  for (const date of dates) {
    const week = weekStartOf(Date.parse(date));
    if (buckets.has(week)) buckets.set(week, buckets.get(week)! + 1);
  }
  return toBuckets(buckets);
}

export interface SessionTrendPoint {
  sessionId: string;
  date: string;
  wordsPerMinute: number | null;
  /** Seconds before answering, on average. */
  responseSeconds: number | null;
  /** Learner's share of speaking time, in %. Null without speech. */
  speakingShare: number | null;
}

/** Per-session trends, oldest first, the most recent `limit` sessions. */
export function sessionTrends(points: readonly SessionPoint[], limit = 20): SessionTrendPoint[] {
  return [...points]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(-limit)
    .map((point) => {
      const total = point.studentSpeakingMs + point.teacherSpeakingMs;
      return {
        sessionId: point.sessionId,
        date: point.date,
        wordsPerMinute: point.wordsPerMinute === null ? null : Math.round(point.wordsPerMinute),
        responseSeconds:
          point.avgResponseLatencyMs === null
            ? null
            : Math.round(point.avgResponseLatencyMs / 100) / 10,
        speakingShare: total > 0 ? Math.round((point.studentSpeakingMs / total) * 100) : null,
      };
    });
}

export interface ProgressSummary {
  sessions: number;
  totalSpeakingMinutes: number;
  /** Average pace over the last five sessions that have one. */
  recentWordsPerMinute: number | null;
  mistakesLast14Days: number;
  mistakesPrevious14Days: number;
}

export function progressSummary(
  points: readonly SessionPoint[],
  mistakeDates: readonly string[],
  now: number,
): ProgressSummary {
  const paces = [...points]
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .map((point) => point.wordsPerMinute)
    .filter((value): value is number => value !== null)
    .slice(0, 5);
  const age = (date: string) => now - Date.parse(date);
  return {
    sessions: points.length,
    totalSpeakingMinutes: Math.round(
      points.reduce((sum, point) => sum + point.studentSpeakingMs, 0) / 60_000,
    ),
    recentWordsPerMinute:
      paces.length > 0 ? Math.round(paces.reduce((a, b) => a + b, 0) / paces.length) : null,
    mistakesLast14Days: mistakeDates.filter((date) => age(date) < 14 * DAY).length,
    mistakesPrevious14Days: mistakeDates.filter(
      (date) => age(date) >= 14 * DAY && age(date) < 28 * DAY,
    ).length,
  };
}
