import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = {
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
};

class RedirectSignal extends Error {
  constructor(readonly url: string) {
    super(`redirect:${url}`);
  }
}

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectSignal(url);
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth }),
}));
vi.mock("@/server/auth/session", () => ({
  getSessionUser: vi.fn(async () => ({ id: "user-1", email: "m@example.com" })),
}));
vi.mock("@/lib/env/public", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/env/public")>();
  return {
    ...actual,
    getSupabasePublicConfig: () => ({ url: "http://supabase.test", publishableKey: "pk" }),
  };
});

const {
  requestPasswordResetAction,
  signInAction,
  signOutAction,
  signUpAction,
  updatePasswordAction,
} = await import("./actions");
const { getSessionUser } = await import("@/server/auth/session");

const idle = { status: "idle" } as const;

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

async function redirectOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof RedirectSignal) return error.url;
    throw error;
  }
  throw new Error("expected a redirect");
}

beforeEach(() => {
  for (const fn of Object.values(auth)) fn.mockReset();
});

describe("signInAction", () => {
  it("returns field errors without calling Supabase", async () => {
    const state = await signInAction(idle, form({ email: "nope" }));
    expect(state.status).toBe("error");
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("redirects to a safe return path on success", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const url = await redirectOf(
      signInAction(idle, form({ email: "M@example.com", password: "pw", next: "/classroom?x=1" })),
    );
    expect(url).toBe("/classroom?x=1");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "m@example.com",
      password: "pw",
    });
  });

  it("ignores an external return path", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    const url = await redirectOf(
      signInAction(
        idle,
        form({ email: "m@example.com", password: "pw", next: "https://evil.example" }),
      ),
    );
    expect(url).toBe("/dashboard");
  });

  it("maps credential errors and keeps the email but not the password", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials" } });
    const state = await signInAction(idle, form({ email: "m@example.com", password: "secret-pw" }));
    expect(state).toMatchObject({ status: "error", values: { email: "m@example.com" } });
    expect(JSON.stringify(state)).not.toContain("secret-pw");
  });
});

describe("signUpAction", () => {
  const valid = {
    displayName: "Marie",
    email: "m@example.com",
    password: "Bonjour2026",
    timezone: "Europe/Paris",
  };

  it("passes profile metadata and a callback URL on the configured site", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null, user: { id: "u" } }, error: null });
    const state = await signUpAction(idle, form(valid));
    expect(state.status).toBe("success");
    const call = auth.signUp.mock.calls[0]![0];
    expect(call.options.data).toEqual({
      display_name: "Marie",
      timezone: "Europe/Paris",
      signup_plan: "free",
    });
    expect(call.options.emailRedirectTo).toBe(
      "http://localhost:3000/auth/callback?next=%2Fonboarding",
    );
  });

  it("goes straight to onboarding when no confirmation is required", async () => {
    auth.signUp.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    expect(await redirectOf(signUpAction(idle, form(valid)))).toBe("/onboarding");
  });

  it("explains a duplicate account", async () => {
    auth.signUp.mockResolvedValue({ data: {}, error: { code: "user_already_exists" } });
    const state = await signUpAction(idle, form(valid));
    expect(state).toMatchObject({
      status: "error",
      message: expect.stringContaining("already exists"),
    });
  });
});

describe("password reset", () => {
  it("answers identically whether or not the account exists", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    const a = await requestPasswordResetAction(idle, form({ email: "known@example.com" }));
    auth.resetPasswordForEmail.mockResolvedValue({ error: { code: "user_not_found" } });
    const b = await requestPasswordResetAction(idle, form({ email: "unknown@example.com" }));
    expect(a.status).toBe("success");
    expect(b.status).toBe("success");
    expect(auth.resetPasswordForEmail.mock.calls[0]![1]).toEqual({
      redirectTo: "http://localhost:3000/auth/callback?next=%2Freset-password",
    });
  });

  it("requires a recovery session to set a new password", async () => {
    vi.mocked(getSessionUser).mockResolvedValueOnce(null);
    const state = await updatePasswordAction(
      idle,
      form({ password: "Bonjour2026", confirmPassword: "Bonjour2026" }),
    );
    expect(state).toMatchObject({ status: "error", message: expect.stringContaining("expired") });
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and continues to the dashboard", async () => {
    auth.updateUser.mockResolvedValue({ error: null });
    const url = await redirectOf(
      updatePasswordAction(idle, form({ password: "Bonjour2026", confirmPassword: "Bonjour2026" })),
    );
    expect(url).toBe("/dashboard");
  });
});

describe("signOutAction", () => {
  it("signs out and returns home", async () => {
    auth.signOut.mockResolvedValue({ error: null });
    expect(await redirectOf(signOutAction())).toBe("/");
    expect(auth.signOut).toHaveBeenCalledOnce();
  });
});
