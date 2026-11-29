import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const { reviewCard, reviewQueue, vocabularyOverview } = await import("./vocabulary");

const user = { id: "user-1", email: "m@example.com" };
const NOW = Date.parse("2026-11-29T12:00:00Z");
const item = (id: string, level: string, lemma = id) => ({
  id,
  lemma,
  part_of_speech: "noun",
  gender: "f",
  level,
  translation_en: `${lemma} (en)`,
  example_fr: null,
  example_en: null,
});

beforeEach(() => {
  fake = createFakeSupabase();
});

describe("vocabulary", () => {
  it("queues due cards first, then new words at the learner's level, skipping harder ones", async () => {
    fake.queue("vocabulary_progress", "select", {
      data: [
        { item_id: "due-late", status: "review", due_at: "2026-11-29T10:00:00Z" },
        { item_id: "due-early", status: "learning", due_at: "2026-11-28T10:00:00Z" },
        { item_id: "later", status: "review", due_at: "2026-12-05T10:00:00Z" },
      ],
      error: null,
    });
    fake.queue("vocabulary_items", "select", {
      data: [
        item("due-late", "A2"),
        item("due-early", "A1"),
        item("later", "A2"),
        item("new-a1", "A1"),
        item("new-a2", "A2"),
        item("new-c1", "C1"),
      ],
      error: null,
    });
    const queue = await reviewQueue(user, "A2", NOW);
    expect(queue.map((card) => card.itemId)).toEqual(["due-early", "due-late", "new-a2", "new-a1"]);
    expect(queue.at(-1)?.status).toBe("new");
  });

  it("summarises due, learned and new words", async () => {
    fake.queue("vocabulary_progress", "select", {
      data: [
        { item_id: "a", status: "review", due_at: "2026-11-29T10:00:00Z" },
        { item_id: "b", status: "mastered", due_at: "2027-01-01T00:00:00Z" },
      ],
      error: null,
    });
    fake.queue("vocabulary_items", "select", {
      data: [item("a", "A2"), item("b", "A2"), item("c", "A2"), item("d", "A1")],
      error: null,
    });
    expect(await vocabularyOverview(user, "A2", NOW)).toEqual({
      due: 1,
      learned: 2,
      newAvailable: 1,
    });
  });

  it("schedules a review and upserts the learner's own progress", async () => {
    fake.queue("vocabulary_items", "select", { data: { id: "w1" }, error: null });
    fake.queue("vocabulary_progress", "select", { data: null, error: null });
    const result = await reviewCard(user, "w1", "good", NOW);
    expect(result).toEqual({ dueAt: "2026-11-30T12:00:00.000Z", status: "learning" });
    const upsert = fake.calls.find(
      (call) => call.table === "vocabulary_progress" && call.op === "upsert",
    );
    expect(upsert?.payload).toMatchObject({
      user_id: "user-1",
      item_id: "w1",
      repetitions: 1,
      interval_days: 1,
      times_correct: 1,
      times_incorrect: 0,
    });
  });

  it("refuses unknown words", async () => {
    fake.queue("vocabulary_items", "select", { data: null, error: null });
    await expect(reviewCard(user, "nope", "good", NOW)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
