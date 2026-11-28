import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetServerEnvCache } from "@/lib/env/server";

import { createFakeSupabase } from "../../tests/helpers/fake-supabase";

let fake = createFakeSupabase();
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => fake.client }));
vi.mock("./learner", () => ({
  getPreferences: vi.fn(async () => ({ store_transcripts: false, subtitles_enabled: true })),
}));

const { loadClassroom } = await import("./classroom");

const user = { id: "user-1", email: "m@example.com" };
const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const row = (overrides: Record<string, unknown> = {}) => ({
  id: SESSION_ID,
  kind: "lesson",
  mode: "friendly",
  level: "B1",
  status: "created",
  material_id: null,
  topic: null,
  started_at: null,
  ended_at: null,
  duration_seconds: null,
  ...overrides,
});

beforeEach(() => {
  fake = createFakeSupabase();
  vi.stubEnv("OPENAI_API_KEY", "");
  resetServerEnvCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetServerEnvCache();
});

describe("loadClassroom", () => {
  it("uses the material title and the learner's privacy settings", async () => {
    fake.queue("learning_sessions", "select", {
      data: row({ material_id: "00000000-0000-4000-8000-0000000000b1" }),
      error: null,
    });
    fake.queue("learning_materials", "select", {
      data: { title: "Souvenirs d’enfance", summary: "Describe your childhood." },
      error: null,
    });
    const data = await loadClassroom(user, SESSION_ID);
    expect(data).toMatchObject({
      title: "Souvenirs d’enfance",
      subtitle: "Describe your childhood.",
      storeTranscripts: false,
      subtitlesEnabled: true,
      teacherAvailable: false,
    });
  });

  it("labels free practice by its topic", async () => {
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    resetServerEnvCache();
    fake.queue("learning_sessions", "select", {
      data: row({ kind: "practice", topic: "le cinéma" }),
      error: null,
    });
    expect(await loadClassroom(user, SESSION_ID)).toMatchObject({
      title: "le cinéma",
      subtitle: "Speaking practice",
      teacherAvailable: true,
    });
  });

  it("returns null for malformed ids and other learners' sessions", async () => {
    expect(await loadClassroom(user, "nope")).toBeNull();
    fake.queue("learning_sessions", "select", { data: null, error: null });
    expect(await loadClassroom(user, SESSION_ID)).toBeNull();
  });
});
