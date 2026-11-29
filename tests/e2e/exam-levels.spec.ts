import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";

import { installProvider, MOCK, mockState, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * Every level runs through the same runner (Day 15). A1 runs end to end; A2,
 * B2 and C1 are checked from briefing to the first task with their own
 * preparation material; C2 adds the audio document, heard twice before
 * preparing (SYNTHETIC tone from the local TTS stand-in — no OpenAI call).
 */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  },
});

interface Definition {
  code: string;
  name: string;
  preparation: { minutes: number; forStages: string[] };
  stages: { key: string; title: string; duration: { min: number; max: number } }[];
}

const definition = (file: string): Definition =>
  JSON.parse(readFileSync(join(__dirname, "../../src/exams/definitions", file), "utf8"));

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

async function audit(page: Page, label: string) {
  // Metadata streams in after navigation; audit once the real title is there.
  await expect(page).toHaveTitle(/.+/);
  const { default: AxeBuilder } = await import("@axe-core/playwright");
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
}

async function startSimulation(page: Page, code: string, name: string) {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] }, { autoReply: true });
  const email = await signUpOnboarded(page, name);
  await page.goto(`/exams/${code}`);
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/);
  return email;
}

async function expectPreparationMaterial(page: Page, exam: Definition) {
  await expect(page.getByRole("heading", { name: "Preparation" })).toBeVisible();
  for (const key of exam.preparation.forStages) {
    const index = exam.stages.findIndex((stage) => stage.key === key);
    await expect(
      page.getByText(`Task ${index + 1} — ${exam.stages[index]!.title}`, { exact: true }).first(),
    ).toBeVisible();
  }
}

async function endEarly(page: Page, email: string) {
  await page.getByRole("button", { name: "End simulation" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "End simulation" }).click();
  await expect(page.getByText("Simulation ended early")).toBeVisible();
  const state = await mockState(page, email);
  expect(state.examAttempts[0]).toMatchObject({ status: "abandoned" });
}

test("DELF A1 runs end to end with its keyword cards and role-play", async ({ page }) => {
  const a1 = definition("delf-a1.json");
  const email = await startSimulation(page, "delf_a1", "Noa");
  await page.clock.install();
  await page.getByRole("button", { name: "Start preparation" }).click();
  await expectPreparationMaterial(page, a1);
  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });

  // Each task ends automatically at its maximum time.
  for (const [index, stage] of a1.stages.entries()) {
    await expect(page.getByText(`Task ${index + 1} of 3`)).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(stage.title);
    await page.clock.fastForward(Math.ceil(stage.duration.max * 60_000) + 1500);
  }
  await expect(page.getByText("DELF A1 simulation complete")).toBeVisible({ timeout: 20_000 });
  // Too little speech for a rating: an honest unrated report, written without a model call.
  await expect(page.getByRole("link", { name: "View your feedback" })).toBeVisible({
    timeout: 20_000,
  });

  const state = await mockState(page, email);
  expect(state.examAttempts[0]).toMatchObject({ exam_code: "delf_a1", status: "completed" });
  expect(
    state.examAttempts[0].stage_timings.map((timing: { stageKey: string }) => timing.stageKey),
  ).toEqual(a1.stages.map((stage) => stage.key));
  expect(state.examEvaluations[0]).toMatchObject({ analysis_model: "none", total_score: null });
});

for (const [file, code] of [
  ["delf-a2.json", "delf_a2"],
  ["delf-b2.json", "delf_b2"],
  ["dalf-c1.json", "dalf_c1"],
] as const) {
  test(`${code}: preparation material and the first task`, async ({ page }) => {
    const exam = definition(file);
    const email = await startSimulation(page, code, "Lou");
    await expect(page.getByRole("heading", { name: `${exam.name} — speaking test` })).toBeVisible();
    await expect(
      page.getByText(`Preparation: ${exam.preparation.minutes} min for`, { exact: false }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Start preparation" }).click();
    await expectPreparationMaterial(page, exam);
    await expect(page.getByLabel(/Preparation time left/)).toBeVisible();
    await page.getByRole("button", { name: "I’m ready — start the test" }).click();
    await expect(page.getByText(`Task 1 of ${exam.stages.length}`)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(exam.stages[0]!.title);
    await endEarly(page, email);
  });
}

test("DALF C2: the audio document is heard twice, then preparation starts", async ({ page }) => {
  const c2 = definition("dalf-c2.json");
  const email = await startSimulation(page, "dalf_c2", "Eli");
  await expect(page.getByText("Listening: an audio document, played 2 times.")).toBeVisible();
  await page.getByRole("button", { name: "Start: listen to the document" }).click();

  await expect(page.getByRole("heading", { name: "Listening" })).toBeVisible();
  await expect(page.getByText("Listening 1 of 2", { exact: true })).toBeVisible();
  await expect(page.getByText(/read by an AI voice .* not an official recording/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Start listening" })).toBeVisible({
    timeout: 15_000,
  });
  await audit(page, "listening");
  await page.getByLabel("Preparation notes").fill("Lecture profonde / lecture rapide");
  await page.getByRole("button", { name: "Start listening" }).click();
  await page.getByRole("button", { name: "Listen a second time" }).click({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Preparation" })).toBeVisible({ timeout: 15_000 });
  await expectPreparationMaterial(page, c2);
  // Notes taken while listening are kept for the preparation.
  await expect(page.getByLabel("Preparation notes")).toHaveValue(
    "Lecture profonde / lecture rapide",
  );

  // The audio was synthesised once, server-side, from the original script; the script never
  // reaches the browser.
  const speech = (await (await page.request.get(`${MOCK}/__speech-requests`)).json()) as {
    model: string;
    voice: string;
    input: string;
    response_format: string;
  }[];
  expect(speech).toHaveLength(1);
  expect(speech[0]).toMatchObject({
    model: "gpt-4o-mini-tts",
    voice: "cedar",
    response_format: "mp3",
  });
  expect(speech[0]!.input).toContain("Bonjour à toutes et à tous");
  expect(await page.content()).not.toContain("Bonjour à toutes et à tous");

  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });
  // The audio document can't be requested again once the test has started.
  const again = await page.evaluate(async () => {
    const id = location.pathname.split("/").at(-1);
    return (await fetch(`/api/sessions/${id}/exam-audio`, { method: "POST" })).status;
  });
  expect(again).toBe(409);
  await endEarly(page, email);
});
