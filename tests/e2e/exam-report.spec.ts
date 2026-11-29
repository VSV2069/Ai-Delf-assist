import { expect, test, type Page } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";
import {
  EXAM_TURNS,
  examEvaluationOutput,
  learnerTurnEvents,
} from "../fixtures/realtime/exam-conversation";

import {
  installProvider,
  MOCK,
  mockState,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * DELF B1 simulation → rubric-based feedback, end to end: the candidate
 * speaks in each task (SYNTHETIC turns from the loopback provider), the
 * server segments the stored transcript by task, asks the analysis stand-in
 * (no OpenAI call) and validates the answer before storing it. Invented
 * evidence and the pronunciation rating are dropped; no full score is shown.
 */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
  await request.post(`${MOCK}/__exam-output`, { data: examEvaluationOutput });
});

const speak = (page: Page, key: keyof typeof EXAM_TURNS, n: number) =>
  page.evaluate(
    (events) => (window as unknown as ProviderWindow).__provider.emit(events),
    learnerTurnEvents(key, n),
  );

async function audit(page: Page, label: string) {
  // Metadata streams in after navigation; audit once the real title is there.
  await expect(page).toHaveTitle(/Report/);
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

test("a completed DELF B1 simulation gets validated feedback against the grid", async ({
  page,
}) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: [] }, { autoReply: true });
  const email = await signUpOnboarded(page, "Sami");

  await page.goto("/exams/delf_b1");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/);
  const sessionId = page.url().split("/").at(-1)!;

  await page.clock.install();
  await page.getByRole("button", { name: "Start preparation" }).click();
  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });

  const finishTask = page.getByRole("button", { name: "Finish this task" });
  await speak(page, "entretien_dirige", 1);
  await expect(page.getByText(EXAM_TURNS.entretien_dirige)).toHaveCount(0); // subtitles off
  await page.clock.fastForward("02:05");
  await finishTask.click();
  await expect(page.getByText("Task 2 of 3")).toBeVisible();

  await speak(page, "exercice_interaction", 2);
  await page.clock.fastForward("03:05");
  await finishTask.click();
  await expect(page.getByText("Task 3 of 3")).toBeVisible();

  await speak(page, "point_de_vue", 3);
  await page.clock.fastForward("05:05");
  await page.getByRole("button", { name: "Finish the test" }).click();
  await expect(page.getByText("DELF B1 simulation complete")).toBeVisible({ timeout: 20_000 });

  const view = page.getByRole("link", { name: "View your feedback" });
  await expect(view).toBeVisible({ timeout: 20_000 });

  // The analysis request was segmented by task and held only the candidate's words.
  const requests = (await (await page.request.get(`${MOCK}/__feedback-requests`)).json()) as {
    input: string;
    text: { format: { name: string } };
  }[];
  expect(requests).toHaveLength(1);
  expect(requests[0]!.text.format.name).toBe("exam_evaluation");
  const input = requests[0]!.input;
  const taskOf = (text: string) => {
    const index = input.indexOf(text);
    return input
      .slice(0, index)
      .match(/\[Task (\d)/g)
      ?.at(-1);
  };
  expect(taskOf(EXAM_TURNS.entretien_dirige)).toBe("[Task 1");
  expect(taskOf(EXAM_TURNS.exercice_interaction)).toBe("[Task 2");
  expect(taskOf(EXAM_TURNS.point_de_vue)).toBe("[Task 3");

  // Stored with the secret-key client, after validation.
  const state = await mockState(page, email);
  expect(state.examEvaluations).toHaveLength(1);
  const stored = state.examEvaluations[0];
  expect(stored).toMatchObject({ total_score: null, max_score: 25, analysis_model: "gpt-5.5" });
  const status = Object.fromEntries(
    stored.criteria.map((criterion: { key: string; status: string }) => [
      criterion.key,
      criterion.status,
    ]),
  );
  expect(status).toEqual({
    tache_entretien: "rated",
    tache_interaction: "rated",
    tache_point_de_vue: "insufficient_evidence",
    lexique: "rated",
    morphosyntaxe: "rated",
    phonologie: "not_assessable",
  });

  await view.click();
  await expect(page).toHaveURL(`/reports/${sessionId}`);
  await expect(
    page.getByRole("heading", { name: "DELF B1 speaking simulation", level: 1 }),
  ).toBeVisible();
  // Partial estimate on the rated criteria only: 2.5 + 4 + 3 + 2.5 out of 4 + 4 + 5 + 4.
  await expect(page.getByTestId("exam-score")).toHaveText("12 / 17");
  await expect(page.getByText(/Partial practice estimate/)).toBeVisible();
  await expect(page.getByText(/not an official DELF or DALF result/).first()).toBeVisible();
  const pronunciation = page.getByRole("listitem").filter({ hasText: "Pronunciation" });
  await expect(pronunciation.getByText("Not assessed", { exact: true })).toBeVisible();
  const pointOfView = page.getByRole("listitem").filter({ hasText: "Task 3 — point of view" });
  await expect(pointOfView.getByText("Not enough to judge", { exact: true })).toBeVisible();
  await expect(page.getByText("Le télétravail détruit la société moderne")).toHaveCount(0);
  await expect(page.getByText("j'habite à Lyon depuis trois ans")).toBeVisible();
  await expect(page.getByText(/Practise a 3-minute point of view/)).toBeVisible();
  await audit(page, "exam report");

  // The Exam Center history shows the labelled partial estimate and links to the report.
  await page.goto("/exams");
  await expect(page.getByText("12/17 partial")).toBeVisible();
  await page.getByRole("link", { name: /DELF B1 .* open report/ }).click();
  await expect(page).toHaveURL(`/reports/${sessionId}`);

  // Re-opening the finished simulation points to its report.
  await page.goto(`/exam/${sessionId}`);
  await expect(page.getByRole("link", { name: "View feedback" })).toHaveAttribute(
    "href",
    `/reports/${sessionId}`,
  );
});
