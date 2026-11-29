import { beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));

const { loadMistakes } = await import("./mistakes");

const user = { id: "user-1", email: "m@example.com" };
const NOW = Date.parse("2026-11-29T12:00:00Z");

beforeEach(() => {
  fake = createFakeSupabase();
});

describe("loadMistakes", () => {
  it("groups the learner's mistakes and links rules to their grammar lesson", async () => {
    fake.queue("grammar_errors", "select", {
      data: [
        {
          rule_key: "passe_compose.auxiliary_etre",
          category: "conjugation",
          original_text: "j’ai resté",
          corrected_text: "je suis resté",
          explanation: "Rester takes être.",
          severity: 2,
          created_at: "2026-11-28T10:00:00Z",
          session_id: "s1",
        },
      ],
      error: null,
    });
    fake.queue("learning_materials", "select", {
      data: [
        {
          id: "m1",
          title: "Passé composé : être ou avoir ?",
          level: "A2",
          content: { ruleKey: "passe_compose.auxiliary_etre" },
        },
        { id: "m2", title: "Broken", level: "A2", content: null },
      ],
      error: null,
    });
    const data = await loadMistakes(user, NOW);
    expect(data.totalMistakes).toBe(1);
    expect(data.weaknesses[0]).toMatchObject({
      ruleKey: "passe_compose.auxiliary_etre",
      status: "new",
    });
    expect(data.lessons).toEqual({
      "passe_compose.auxiliary_etre": {
        id: "m1",
        title: "Passé composé : être ou avoir ?",
        level: "A2",
      },
    });
    expect(fake.calls[0]?.filters).toContainEqual(["eq", "user_id", "user-1"]);
  });

  it("surfaces database errors", async () => {
    fake.queue("grammar_errors", "select", { data: null, error: { code: "XX000" } });
    fake.queue("learning_materials", "select", { data: [], error: null });
    await expect(loadMistakes(user, NOW)).rejects.toMatchObject({ code: "XX000" });
  });
});
