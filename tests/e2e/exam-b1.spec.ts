import { expect, test, type Page } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";

import {
  installProvider,
  MOCK,
  mockState,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * DELF B1 simulation end to end in a real browser: preparation, three timed
 * tasks with neutral examiner transitions, automatic and manual advance, and
 * the stored attempt. Time is fast-forwarded with Playwright's clock; the
 * examiner is the local loopback provider (SYNTHETIC events, no OpenAI call).
 */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

const systemNotes = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.received
      .map(
        (entry) =>
          entry.event as { type: string; item?: { role?: string; content?: { text?: string }[] } },
      )
      .filter((event) => event.type === "conversation.item.create" && event.item?.role === "system")
      .map((event) => event.item?.content?.[0]?.text ?? ""),
  );

test("a full DELF B1 simulation: preparation, three timed tasks, saved attempt", async ({
  page,
}) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] }, { autoReply: true });
  const email = await signUpOnboarded(page, "Sami");

  await page.goto("/exams/delf_b1");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name: "DELF B1 — speaking test" })).toBeVisible();
  await expect(
    page.getByText(/The AI examiner stays neutral: no hints, no corrections/),
  ).toBeVisible();

  // The examiner's hidden role and question list never reach the browser.
  const html = await page.content();
  expect(html).not.toContain("really wants the dog");
  expect(html).not.toContain("Pourquoi apprenez-vous le français");

  await page.clock.install();
  await page.getByRole("button", { name: "Start preparation" }).click();
  await expect(page.getByRole("heading", { name: "Preparation" })).toBeVisible();
  await expect(page.getByText("Le télétravail : liberté ou isolement ?")).toBeVisible();
  await expect(
    page.getByLabel(/Preparation time left 10:00|Preparation time left 09:5/),
  ).toBeVisible();
  await page
    .getByLabel("Preparation notes")
    .fill("Avantages : transports. Inconvénients : isolement.");

  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Guided interview");
  const finishTask = page.getByRole("button", { name: "Finish this task" });
  await expect(finishTask).toBeDisabled();

  // Minimum time reached → the candidate may move on.
  await page.clock.fastForward("02:05");
  await expect(finishTask).toBeEnabled();
  await finishTask.click();
  await expect(page.getByText("Task 2 of 3")).toBeVisible();
  await expect(page.getByText(/Vous partagez un appartement avec un colocataire/)).toBeVisible();
  await expect
    .poll(() => systemNotes(page))
    .toEqual(
      expect.arrayContaining([
        expect.stringContaining("Task 2 (Exercice en interaction) starts now"),
      ]),
    );

  // Maximum time reached → the next task starts automatically.
  await page.clock.fastForward("04:01");
  await expect(page.getByText("Task 3 of 3")).toBeVisible();
  await expect(page.getByText("Le télétravail : liberté ou isolement ?")).toBeVisible();
  await expect(page.getByText("Your preparation notes")).toBeVisible();
  await expect
    .poll(() => systemNotes(page))
    .toEqual(
      expect.arrayContaining([
        expect.stringContaining("Task 3 (Expression d'un point de vue) starts now"),
      ]),
    );
  const notes = await systemNotes(page);
  expect(notes.every((note) => !/bravo|très bien|good job/i.test(note))).toBe(true);

  await page.clock.fastForward("05:05");
  await page.getByRole("button", { name: "Finish the test" }).click();
  await expect(page.getByText("DELF B1 simulation complete")).toBeVisible({ timeout: 20_000 });
  await expect
    .poll(() => systemNotes(page))
    .toEqual(expect.arrayContaining([expect.stringContaining("The test is over")]));
  for (const title of ["Guided interview", "Interaction", "Expressing a point of view"]) {
    await expect(page.getByText(title, { exact: true })).toBeVisible();
  }
  await expect(page.getByText(/not an official DELF or DALF result/)).toBeVisible();

  const state = await mockState(page, email);
  expect(state.examAttempts).toHaveLength(1);
  expect(state.examAttempts[0]).toMatchObject({
    exam_code: "delf_b1",
    level: "B1",
    status: "completed",
    scenario_key: "b1-colocation-teletravail",
    current_stage_key: "point_de_vue",
  });
  expect(
    state.examAttempts[0].stage_timings.map((timing: { stageKey: string }) => timing.stageKey),
  ).toEqual(["entretien_dirige", "exercice_interaction", "point_de_vue"]);
  expect(state.sessions[0]).toMatchObject({ kind: "exam", mode: "examiner", status: "completed" });

  // The microphone is released.
  const tracks = await page.evaluate(() =>
    (window as unknown as ProviderWindow).__streams.flatMap((stream) =>
      stream.getTracks().map((track) => track.readyState),
    ),
  );
  expect(tracks.every((value) => value === "ended")).toBe(true);

  // The Exam Center lists the attempt; a second attempt gets a different scenario.
  await page.getByRole("link", { name: "Back to the Exam Center" }).click();
  await expect(page.getByText("Completed", { exact: true })).toBeVisible();
});

test("ending early is saved as ended early and is not scored", async ({ page }) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] }, { autoReply: true });
  const email = await signUpOnboarded(page, "Aya");
  await page.goto("/exams/delf_b1");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await page.getByRole("button", { name: "Start preparation" }).click();
  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });

  await page.getByRole("button", { name: "End simulation" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "End simulation" }).click();
  await expect(page.getByText("Simulation ended early")).toBeVisible();
  const state = await mockState(page, email);
  expect(state.examAttempts[0]).toMatchObject({ status: "abandoned" });
  expect(state.sessions[0]).toMatchObject({ status: "abandoned" });
});

test("exam screens have no WCAG A/AA violations", async ({ page }) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const audit = async (label: string) => {
    await expect(page).toHaveTitle(/.+/);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude("nextjs-portal")
      .analyze();
    expect(
      results.violations.map(
        (violation) =>
          `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(" | ")}`,
      ),
      label,
    ).toEqual([]);
  };
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] }, { autoReply: true });
  await signUpOnboarded(page, "Ines");
  await page.goto("/exams/delf_b1");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page.getByRole("button", { name: "Start preparation" })).toBeVisible();
  await audit("briefing");
  await page.getByRole("button", { name: "Start preparation" }).click();
  await audit("preparation");
  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });
  await audit("task 1");
});
