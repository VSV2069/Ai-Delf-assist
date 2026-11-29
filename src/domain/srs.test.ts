import { describe, expect, it } from "vitest";

import { MASTERED_DAYS, NEW_CARD, scheduleCard } from "./srs";

const NOW = Date.parse("2026-11-29T12:00:00Z");
const days = (iso: string) => (Date.parse(iso) - NOW) / 86_400_000;

describe("spaced repetition", () => {
  it("brings a forgotten card back in ten minutes and lowers its ease", () => {
    const card = scheduleCard(NEW_CARD, "again", NOW);
    expect(card).toMatchObject({ repetitions: 0, intervalDays: 0, status: "learning" });
    expect(Date.parse(card.dueAt) - NOW).toBe(10 * 60_000);
    expect(card.easeFactor).toBeLessThan(2.5);
  });

  it("grows intervals 1 → 6 → interval × ease for good answers", () => {
    const first = scheduleCard(NEW_CARD, "good", NOW);
    expect(first).toMatchObject({ repetitions: 1, intervalDays: 1, status: "learning" });
    const second = scheduleCard(first, "good", NOW);
    expect(second).toMatchObject({ repetitions: 2, intervalDays: 6, status: "review" });
    const third = scheduleCard(second, "good", NOW);
    expect(third.intervalDays).toBe(Math.round(6 * third.easeFactor));
    expect(days(third.dueAt)).toBe(third.intervalDays);
  });

  it("shortens hard answers, lengthens easy ones, never drops ease below 1.3", () => {
    const base = { easeFactor: 2.5, intervalDays: 10, repetitions: 3 };
    expect(scheduleCard(base, "hard", NOW).intervalDays).toBeLessThan(
      scheduleCard(base, "good", NOW).intervalDays,
    );
    expect(scheduleCard(base, "easy", NOW).intervalDays).toBeGreaterThan(
      scheduleCard(base, "good", NOW).intervalDays,
    );
    let card = { easeFactor: 1.35, intervalDays: 1, repetitions: 1 };
    for (let i = 0; i < 5; i++) card = scheduleCard(card, "again", NOW);
    expect(card.easeFactor).toBe(1.3);
  });

  it("marks long intervals as mastered", () => {
    const card = scheduleCard({ easeFactor: 2.5, intervalDays: 15, repetitions: 4 }, "good", NOW);
    expect(card.intervalDays).toBeGreaterThanOrEqual(MASTERED_DAYS);
    expect(card.status).toBe("mastered");
  });
});
