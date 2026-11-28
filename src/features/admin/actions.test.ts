import { beforeEach, describe, expect, it, vi } from "vitest";

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const LEARNER_ID = "22222222-2222-4222-8222-222222222222";

const updateUserById = vi.fn();
const deleteUser = vi.fn();
const rpc = vi.fn();
const env = { SUPABASE_SECRET_KEY: "sb_secret_test" as string | undefined };
const requireAdmin = vi.fn(async () => ({ id: ADMIN_ID, email: "owner@example.com" }));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/admin", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/env/server", () => ({ getServerEnv: () => env }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({ auth: { admin: { updateUserById, deleteUser } } }),
}));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: async () => ({ rpc }) }));

const { deleteUserAction, setMaterialPublishedAction, setUserBlockedAction } =
  await import("./actions");

beforeEach(() => {
  updateUserById.mockReset().mockResolvedValue({ error: null });
  deleteUser.mockReset().mockResolvedValue({ error: null });
  rpc.mockReset().mockResolvedValue({ error: null });
  requireAdmin.mockClear();
  env.SUPABASE_SECRET_KEY = "sb_secret_test";
});

describe("admin actions", () => {
  it("always verify the admin first", async () => {
    requireAdmin.mockRejectedValueOnce(new Error("NEXT_NOT_FOUND"));
    await expect(setUserBlockedAction(LEARNER_ID, true)).rejects.toThrow("NEXT_NOT_FOUND");
    expect(updateUserById).not.toHaveBeenCalled();
  });

  it("block with a long ban and record the action", async () => {
    expect(await setUserBlockedAction(LEARNER_ID, true)).toEqual({ ok: true });
    expect(updateUserById).toHaveBeenCalledWith(LEARNER_ID, { ban_duration: "876000h" });
    expect(rpc).toHaveBeenCalledWith(
      "admin_record_action",
      expect.objectContaining({ p_action: "user_blocked", p_target_user_id: LEARNER_ID }),
    );
  });

  it("unblock by lifting the ban", async () => {
    await setUserBlockedAction(LEARNER_ID, false);
    expect(updateUserById).toHaveBeenCalledWith(LEARNER_ID, { ban_duration: "none" });
  });

  it("never act on the admin's own account", async () => {
    expect(await setUserBlockedAction(ADMIN_ID, true)).toMatchObject({ ok: false });
    expect(await deleteUserAction(ADMIN_ID, "DELETE")).toMatchObject({ ok: false });
    expect(updateUserById).not.toHaveBeenCalled();
    expect(deleteUser).not.toHaveBeenCalled();
  });

  it("require typed confirmation and a valid id to delete", async () => {
    expect(await deleteUserAction(LEARNER_ID, "yes")).toMatchObject({ ok: false });
    expect(await deleteUserAction("not-a-uuid", "DELETE")).toMatchObject({ ok: false });
    expect(await deleteUserAction(LEARNER_ID, "DELETE")).toEqual({ ok: true });
    expect(deleteUser).toHaveBeenCalledWith(LEARNER_ID);
  });

  it("explain when the secret key is missing", async () => {
    env.SUPABASE_SECRET_KEY = undefined;
    const result = await setUserBlockedAction(LEARNER_ID, true);
    expect(result).toMatchObject({
      ok: false,
      message: expect.stringContaining("SUPABASE_SECRET_KEY"),
    });
  });

  it("publish through the audited database function", async () => {
    const id = "33333333-3333-4333-8333-333333333333";
    expect(await setMaterialPublishedAction(id, false)).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith("admin_set_material_published", {
      p_material_id: id,
      p_published: false,
    });
  });
});
