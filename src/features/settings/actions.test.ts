import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.fn();
const update = vi.fn();
const eq = vi.fn();
const deleteUser = vi.fn();

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/server/auth/session", () => ({
  requireUser: vi.fn(async () => ({ id: "user-1", email: "m@example.com" })),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    rpc,
    from: () => ({
      update: (row: unknown) => (update(row), { eq: (...args: unknown[]) => eq(...args) }),
    }),
    auth: { signOut: vi.fn() },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({ auth: { admin: { deleteUser } } }),
}));
const env = { SUPABASE_SECRET_KEY: undefined as string | undefined };
vi.mock("@/lib/env/server", () => ({ getServerEnv: () => env }));

const { deleteAccountAction, deleteLearningDataAction, updatePreferencesAction } =
  await import("./actions");

beforeEach(() => {
  rpc.mockReset();
  update.mockReset();
  eq.mockReset();
  deleteUser.mockReset();
  env.SUPABASE_SECRET_KEY = undefined;
});

describe("destructive settings actions", () => {
  it("refuse without the exact confirmation phrase", async () => {
    expect(await deleteLearningDataAction("delete")).toMatchObject({ ok: false });
    expect(await deleteAccountAction("")).toMatchObject({ ok: false });
    expect(rpc).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("delete learning data through the database function", async () => {
    rpc.mockResolvedValue({ data: 3, error: null });
    expect(await deleteLearningDataAction("DELETE")).toEqual({
      ok: true,
      data: { deletedSessions: 3 },
    });
    expect(rpc).toHaveBeenCalledWith("delete_my_learning_data");
  });

  it("say honestly when account deletion is not configured", async () => {
    const result = await deleteAccountAction("DELETE");
    expect(result).toMatchObject({
      ok: false,
      message: expect.stringContaining("SUPABASE_SECRET_KEY"),
    });
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("delete only the verified user's own account", async () => {
    env.SUPABASE_SECRET_KEY = "sb_secret_test";
    deleteUser.mockResolvedValue({ error: null });
    await expect(deleteAccountAction("DELETE")).rejects.toThrow("redirect:/?account=deleted");
    expect(deleteUser).toHaveBeenCalledWith("user-1");
  });
});

describe("updatePreferencesAction", () => {
  it("validates before writing and scopes the update to the learner", async () => {
    expect(await updatePreferencesAction({ teacherMode: "bossy" })).toMatchObject({ ok: false });
    expect(update).not.toHaveBeenCalled();

    eq.mockResolvedValue({ error: null });
    const result = await updatePreferencesAction({
      teacherMode: "examiner",
      supportLanguage: "fr",
      speechSpeed: 1,
      subtitlesEnabled: false,
      pauseNudgeSeconds: 8,
      pauseHelpSeconds: 20,
      storeTranscripts: false,
      cameraAnalysisEnabled: true,
      dataRetentionDays: null,
    });
    expect(result).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ teacher_mode: "examiner", store_transcripts: false }),
    );
    expect(eq).toHaveBeenCalledWith("user_id", "user-1");
  });
});
