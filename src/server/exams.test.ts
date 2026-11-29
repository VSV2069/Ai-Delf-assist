import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const { listExamAttempts } = await import("./exams");
const user = { id: "user-1", email: "m@example.com" };

beforeEach(() => {
  fake = createFakeSupabase();
});

describe("listExamAttempts", () => {
  it("joins evaluations and ignores unknown exam codes", async () => {
    fake.queue("exam_attempts", "select", {
      data: [
        {
          id: "a1",
          session_id: "s1",
          exam_code: "delf_b1",
          status: "completed",
          started_at: "2026-11-29T10:00:00Z",
          completed_at: "2026-11-29T10:20:00Z",
        },
        {
          id: "a2",
          session_id: "s2",
          exam_code: "legacy_x",
          status: "completed",
          started_at: "2026-11-28T10:00:00Z",
          completed_at: null,
        },
      ],
      error: null,
    });
    fake.queue("exam_evaluations", "select", {
      data: [
        {
          attempt_id: "a1",
          total_score: null,
          max_score: 25,
          criteria: [
            {
              key: "lexique",
              label: "Vocabulary",
              officialLabel: "Lexique",
              stageKey: null,
              status: "rated",
              levelIndex: 2,
              levelLabel: "B1",
              points: 3,
              maxPoints: 5,
              justification: "ok",
              evidence: [],
            },
            {
              key: "phonologie",
              label: "Pronunciation",
              officialLabel: "Phonologie",
              stageKey: null,
              status: "not_assessable",
              levelIndex: null,
              levelLabel: null,
              points: null,
              maxPoints: 4,
              justification: "",
              evidence: [],
            },
          ],
        },
      ],
      error: null,
    });
    const attempts = await listExamAttempts(user);
    expect(attempts).toEqual([
      expect.objectContaining({
        id: "a1",
        code: "delf_b1",
        totalScore: null,
        score: {
          complete: false,
          assessedPoints: 3,
          assessedMax: 5,
          maxScore: 25,
          levelsOnly: false,
        },
      }),
    ]);
    expect(fake.calls[0]?.filters).toContainEqual(["eq", "user_id", "user-1"]);
  });

  it("returns an empty list without querying evaluations", async () => {
    fake.queue("exam_attempts", "select", { data: [], error: null });
    expect(await listExamAttempts(user)).toEqual([]);
    expect(fake.calls.some((call) => call.table === "exam_evaluations")).toBe(false);
  });
});
