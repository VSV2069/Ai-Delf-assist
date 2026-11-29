import { expect, test, type APIRequestContext, type Page } from "./helpers/fixtures";

import { MOCK, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * Required scenario #12 — accessing another user's data — in the browser.
 * The stand-in keeps every user's rows apart the way RLS does (the policies
 * themselves are verified by pgTAP); this checks what the app does when a
 * signed-in learner targets someone else's session: nothing is shown, the
 * API answers 404 with the error envelope, and cross-site or signed-out
 * requests are refused before any work.
 */
test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

async function startLesson(page: Page): Promise<string> {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/classroom\/[0-9a-f-]{36}$/);
  return new URL(page.url()).pathname.split("/").pop()!;
}

async function post(request: APIRequestContext, path: string, origin: string | null, data = {}) {
  const response = await request.post(path, {
    data,
    headers: origin ? { origin } : {},
  });
  return { status: response.status(), body: (await response.json()) as unknown };
}

test("a learner can't open or act on another learner's session", async ({ page, browser }) => {
  const origin = new URL(test.info().project.use.baseURL!).origin;
  await signUpOnboarded(page, "Anna");
  const sessionId = await startLesson(page);
  await expect(page.getByRole("button", { name: "Join the lesson" })).toBeVisible();

  const other = await browser.newContext({ baseURL: origin });
  const intruder = await other.newPage();
  try {
    await signUpOnboarded(intruder, "Bruno");
    for (const path of [`/classroom/${sessionId}`, `/reports/${sessionId}`, `/exam/${sessionId}`]) {
      await intruder.goto(path);
      await expect(
        intruder.getByRole("heading", { name: "This page doesn’t exist." }),
        path,
      ).toBeVisible();
      await expect(intruder.getByRole("button", { name: "Join the lesson" })).toHaveCount(0);
    }

    // Valid requests, so the ownership check is what answers.
    const bodies: Record<string, object> = {
      start: {},
      complete: {},
      abandon: {},
      evaluate: { turns: [] },
      messages: {
        messages: [{ providerItemId: "item_x", role: "student", content: "Bonjour", sequence: 0 }],
      },
    };
    for (const [action, body] of Object.entries(bodies)) {
      const result = await post(
        intruder.request,
        `/api/sessions/${sessionId}/${action}`,
        origin,
        body,
      );
      expect(result.status, action).toBe(404);
      expect(result.body, action).toMatchObject({ error: { code: "NOT_FOUND" } });
    }
    const secret = await post(intruder.request, "/api/realtime/client-secret", origin, {
      sessionId,
    });
    expect(secret.status).toBe(404);

    // Cross-site and origin-less requests are refused before identity or body.
    expect((await post(intruder.request, `/api/sessions/${sessionId}/start`, null)).status).toBe(
      403,
    );
    expect(
      (await post(intruder.request, `/api/sessions/${sessionId}/start`, "https://evil.example"))
        .body,
    ).toMatchObject({ error: { code: "FORBIDDEN" } });
  } finally {
    await other.close();
  }

  // Signed out: 401, and the owner still has their lesson.
  const anonymous = await browser.newContext({ baseURL: origin });
  try {
    const result = await post(anonymous.request, `/api/sessions/${sessionId}/start`, origin);
    expect(result.status).toBe(401);
    expect(result.body).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  } finally {
    await anonymous.close();
  }
  await page.reload();
  await expect(page.getByRole("button", { name: "Join the lesson" })).toBeVisible();
});
