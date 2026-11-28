import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSessionUser = vi.fn();
const saveTranscriptBatch = vi.fn();

vi.mock("@/server/auth/session", () => ({ getSessionUser: () => getSessionUser() }));
vi.mock("@/server/transcripts", () => ({
  saveTranscriptBatch: (...args: unknown[]) => saveTranscriptBatch(...args),
}));
vi.mock("@/lib/env/public", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env/public")>()),
  getSupabasePublicConfig: () => ({ url: "http://supabase.test", publishableKey: "pk" }),
}));

const { POST } = await import("@/app/api/sessions/[id]/messages/route");

const SESSION_ID = "6f9619ff-8b86-4d11-b42d-00c04fc964ff";
const user = { id: "user-1", email: "m@example.com" };
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const message = { providerItemId: "item_l1", role: "student", content: "Bonjour", sequence: 1 };

function post(body: unknown, origin = "http://localhost:3000") {
  return new NextRequest(`http://localhost:3000/api/sessions/${SESSION_ID}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue(user);
  saveTranscriptBatch.mockReset().mockResolvedValue({ storageEnabled: true, stored: 1 });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/sessions/:id/messages", () => {
  it("stores a valid batch", async () => {
    const response = await POST(post({ messages: [message] }), params(SESSION_ID));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ storageEnabled: true, stored: 1 });
    expect(saveTranscriptBatch).toHaveBeenCalledWith(user, SESSION_ID, {
      messages: [message],
    });
  });

  it("rejects empty, oversized and malformed batches", async () => {
    const empty = await POST(post({ messages: [] }), params(SESSION_ID));
    const tooMany = await POST(
      post({
        messages: Array.from({ length: 51 }, (_, index) => ({ ...message, sequence: index })),
      }),
      params(SESSION_ID),
    );
    const badRole = await POST(
      post({ messages: [{ ...message, role: "system" }] }),
      params(SESSION_ID),
    );
    const teacherConfidence = await POST(
      post({ messages: [{ ...message, role: "teacher", confidence: 0.5 }] }),
      params(SESSION_ID),
    );
    for (const response of [empty, tooMany, badRole, teacherConfidence]) {
      expect(response.status).toBe(400);
    }
    expect(saveTranscriptBatch).not.toHaveBeenCalled();
  });

  it("requires same origin, a user and a valid id", async () => {
    expect(
      (await POST(post({ messages: [message] }, "https://evil.example"), params(SESSION_ID)))
        .status,
    ).toBe(403);
    expect((await POST(post({ messages: [message] }), params("nope"))).status).toBe(404);
    getSessionUser.mockResolvedValue(null);
    expect((await POST(post({ messages: [message] }), params(SESSION_ID))).status).toBe(401);
    expect(saveTranscriptBatch).not.toHaveBeenCalled();
  });
});
