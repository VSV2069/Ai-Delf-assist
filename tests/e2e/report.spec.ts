import { expect, test } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";
import {
  REPORT_TURN_2,
  reportFeedbackOutput,
  reportLearnerEvents,
} from "../fixtures/realtime/report-conversation";

import {
  installProvider,
  MOCK,
  mockState,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * Day 9 vertical slice: lesson → controls → end → AI report (written by the
 * server through the local Responses API stand-in) → report page → dashboard.
 * All provider output here is SYNTHETIC.
 */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
  await request.post(`${MOCK}/__feedback-output`, { data: reportFeedbackOutput });
});

const received = (page: import("@playwright/test").Page) =>
  page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.received.map((entry) => entry.event),
  );

test("full journey: talk, use the controls, finish and read the validated report", async ({
  page,
}) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: reportLearnerEvents });
  const email = await signUpOnboarded(page, "Elise");

  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText(REPORT_TURN_2);

  // Controls steer the teacher with a system note + a reply request.
  await page.getByRole("button", { name: "Repeat" }).click();
  await page.getByRole("button", { name: "Slower" }).click();
  await expect
    .poll(async () => (await received(page)).map((event) => event.type))
    .toEqual(
      expect.arrayContaining(["session.update", "conversation.item.create", "response.create"]),
    );
  const events = (await received(page)) as {
    type: string;
    item?: { role?: string; content?: { text?: string }[] };
    session?: { audio?: { output?: { speed?: number } } };
  }[];
  const notes = events
    .filter((event) => event.type === "conversation.item.create" && event.item?.role === "system")
    .map((event) => event.item?.content?.[0]?.text ?? "");
  expect(notes.some((text) => text.includes("asked you to repeat"))).toBe(true);
  expect(notes.some((text) => text.includes("speak more slowly"))).toBe(true);
  const speed = events.find((event) => event.type === "session.update")?.session?.audio?.output
    ?.speed;
  expect(speed).toBeLessThan(1);

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await page.getByRole("link", { name: "See your report" }).click();
  await expect(page).toHaveURL(/\/reports\/[0-9a-f-]{36}$/);

  // Validated report: invented evidence and corrections are gone.
  await expect(page.getByText(/You told a clear story about your weekend/)).toBeVisible();
  await expect(page.getByText("Keep working on it")).toBeVisible();
  await expect(page.getByText("j’ai resté à la maison")).toBeVisible();
  await expect(page.getByText("je suis resté", { exact: true })).toBeVisible();
  await expect(page.getByText("j’ai mangé des pommes")).toHaveCount(0);
  await expect(page.getByText("une phrase jamais dite")).toHaveCount(0);
  await expect(page.getByText("Invented evidence.")).toHaveCount(0);
  await expect(page.getByText("Not enough to judge").first()).toBeVisible();
  await expect(page.getByText("Not assessed")).toBeVisible();
  await expect(page.getByText(/not an official DELF or DALF result/)).toBeVisible();
  const speaking = page.locator('[data-slot="card"]', { hasText: "Your speaking" });
  await expect(speaking.getByText("27", { exact: true })).toBeVisible();
  await expect(speaking.getByText("11 s", { exact: true })).toBeVisible();

  // Stored server-side with the secret key; the model call kept nothing at the provider.
  const state = await mockState(page, email);
  expect(state.reports).toHaveLength(1);
  expect(state.reports[0]).toMatchObject({ analysis_model: "gpt-5.5" });
  expect(state.grammarErrors.map((row: { original_text: string }) => row.original_text)).toEqual([
    "j’ai resté",
  ]);
  expect(state.analytics[0]).toMatchObject({ words_spoken: 27, student_turns: 2 });
  const [feedbackRequest] = await (await page.request.get(`${MOCK}/__feedback-requests`)).json();
  expect(feedbackRequest).toMatchObject({
    store: false,
    text: { format: { type: "json_schema" } },
  });
  expect(feedbackRequest.input).toContain(REPORT_TURN_2);

  // The dashboard lists the report and the recurring mistake.
  await page.getByRole("main").getByRole("link", { name: "Dashboard" }).click();
  const recent = page.locator('[data-slot="card"]', { hasText: "Recent sessions" });
  await expect(recent.getByRole("link", { name: /Report/ })).toBeVisible();
  await expect(page.getByText("Passé composé — être or avoir").first()).toBeVisible();
});

test("after a silence the teacher gets a gentle nudge (no audio involved)", async ({ page }) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] });
  await signUpOnboarded(page, "Yann");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText("Bonjour Marie");

  // Default nudge threshold: 8 s after the teacher stopped speaking.
  await expect
    .poll(
      async () =>
        ((await received(page)) as { type: string; item?: { content?: { text?: string }[] } }[])
          .filter((event) => event.type === "conversation.item.create")
          .map((event) => event.item?.content?.[0]?.text ?? ""),
      { timeout: 15_000 },
    )
    .toEqual([expect.stringContaining("silent")]);
  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await expect(page.getByRole("link", { name: "See your report" })).toBeVisible();
});
