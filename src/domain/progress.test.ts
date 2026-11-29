import { describe, expect, it } from "vitest";

import {
  progressSummary,
  sessionTrends,
  weekStartOf,
  weeklyCounts,
  weeklySpeakingMinutes,
  type SessionPoint,
} from "./progress";

// Sunday 29 November 2026, noon UTC.
const NOW = Date.parse("2026-11-29T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

/** Synthetic sessions written for these tests. */
function point(days: number, overrides: Partial<SessionPoint> = {}): SessionPoint {
  return {
    sessionId: `s${days}`,
    date: daysAgo(days),
    studentSpeakingMs: 120_000,
    teacherSpeakingMs: 60_000,
    wordsPerMinute: 80,
    avgResponseLatencyMs: 2300,
    longPauseCount: 1,
    ...overrides,
  };
}

describe("progress aggregation", () => {
  it("starts weeks on Monday (UTC)", () => {
    expect(new Date(weekStartOf(NOW)).toISOString()).toBe("2026-11-23T00:00:00.000Z");
  });

  it("sums speaking minutes per week, including empty weeks, oldest first", () => {
    const weeks = weeklySpeakingMinutes([point(0), point(1), point(8), point(90)], NOW, 4);
    expect(weeks).toEqual([
      { weekStart: "2026-11-02", value: 0 },
      { weekStart: "2026-11-09", value: 0 },
      { weekStart: "2026-11-16", value: 2 },
      { weekStart: "2026-11-23", value: 4 },
    ]);
  });

  it("counts events per week", () => {
    expect(weeklyCounts([daysAgo(0), daysAgo(2), daysAgo(9)], NOW, 2)).toEqual([
      { weekStart: "2026-11-16", value: 1 },
      { weekStart: "2026-11-23", value: 2 },
    ]);
  });

  it("builds per-session trends with pace, answer time and speaking share", () => {
    const trends = sessionTrends(
      [point(1), point(5, { wordsPerMinute: null, studentSpeakingMs: 0, teacherSpeakingMs: 0 })],
      10,
    );
    expect(trends).toEqual([
      {
        sessionId: "s5",
        date: daysAgo(5),
        wordsPerMinute: null,
        responseSeconds: 2.3,
        speakingShare: null,
      },
      {
        sessionId: "s1",
        date: daysAgo(1),
        wordsPerMinute: 80,
        responseSeconds: 2.3,
        speakingShare: 67,
      },
    ]);
    expect(sessionTrends([point(1), point(2), point(3)], 2).map((item) => item.sessionId)).toEqual([
      "s2",
      "s1",
    ]);
  });

  it("summarises sessions, speaking time, recent pace and mistakes", () => {
    const summary = progressSummary(
      [
        point(1, { wordsPerMinute: 90 }),
        point(2, { wordsPerMinute: 70 }),
        point(3, { wordsPerMinute: null }),
      ],
      [daysAgo(1), daysAgo(3), daysAgo(20)],
      NOW,
    );
    expect(summary).toEqual({
      sessions: 3,
      totalSpeakingMinutes: 6,
      recentWordsPerMinute: 80,
      mistakesLast14Days: 2,
      mistakesPrevious14Days: 1,
    });
    expect(progressSummary([], [], NOW).recentWordsPerMinute).toBeNull();
  });
});
