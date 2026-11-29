import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WRITING } from "@/content/writing";
import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({ getPreferences: vi.fn(async () => ({ support_language: "en" })) }));

const { evaluateWriting } = await import("./writing");

const user = { id: "user-1", email: "m@example.com" };
const task = WRITING[0]!;
/** Synthetic learner text. */
const text =
  "Salut Marc ! Je t’invite à mon anniversaire samedi soir chez moi, à vingt heures. On va manger une pizza et danser ensemble. Réponds-moi avant jeudi, s’il te plaît !";
const allowed = {
  data: [{ allowed: true, remaining: 10, reset_at: new Date(Date.now() + 3600_000).toISOString() }],
  error: null,
};
const materialRow = {
  id: "m1",
  slug: task.slug,
  kind: "writing",
  level: task.level,
  title: task.title,
  summary: task.summary,
  estimated_minutes: task.estimatedMinutes,
  content: task.content,
};

let generate: ReturnType<typeof vi.fn>;
const deps = () => ({ generate: () => generate as never });

beforeEach(() => {
  fake = createFakeSupabase();
  fake.rpcResult("consume_rate_limit", allowed);
  generate = vi.fn(async () => ({
    criteria: [{ index: 0, result: "met", comment: "Clear.", evidence: ["samedi soir chez moi"] }],
    corrections: [],
    strengths: ["Friendly."],
    improvements: [],
    summary: "Nice invitation.",
  }));
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  resetServerEnvCache();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("evaluateWriting", () => {
  it("returns validated feedback and stores nothing", async () => {
    fake.queue("learning_materials", "select", { data: materialRow, error: null });
    const feedback = await evaluateWriting(user, { slug: task.slug, text }, deps());
    expect(feedback.criteria[0]).toMatchObject({ result: "met" });
    expect(feedback.wordCount).toBeGreaterThan(20);
    const request = generate.mock.calls[0]?.[0] as { input: string; model: string };
    expect(request.model).toBe("gpt-5.5");
    expect(request.input).toContain(text);
    expect(fake.calls.some((call) => call.op === "insert" || call.op === "upsert")).toBe(false);
  });

  it("asks for more text before calling the model", async () => {
    fake.queue("learning_materials", "select", { data: materialRow, error: null });
    await expect(
      evaluateWriting(user, { slug: task.slug, text: "Salut, viens samedi." }, deps()),
    ).rejects.toMatchObject({ code: "INVALID_REQUEST" });
    expect(generate).not.toHaveBeenCalled();
    expect(fake.client.rpc).not.toHaveBeenCalled();
  });

  it("refuses unknown tasks", async () => {
    fake.queue("learning_materials", "select", { data: null, error: null });
    await expect(evaluateWriting(user, { slug: "nope", text }, deps())).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
