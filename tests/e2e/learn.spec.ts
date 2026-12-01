import { expect, test, type Page } from "./helpers/fixtures";

import { MOCK, mockState, signUpOnboarded, type ProviderWindow } from "./helpers/realtime-provider";

/**
 * Learning Center (Day 19): every area works with real catalogue content —
 * grammar and reading checked on the device, listening and pronunciation with
 * the AI-voiced recording from the local TTS stand-in, flashcards saved to the
 * learner's progress, writing feedback validated (SYNTHETIC model answer).
 * No OpenAI call.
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

async function audit(page: Page, label: string, title: RegExp) {
  await expect(page).toHaveTitle(title);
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

test("the hub lists every area; grammar and reading are checked on the device", async ({
  page,
}) => {
  await signUpOnboarded(page, "Elsa");
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learning Center", level: 1 })).toBeVisible();
  for (const area of [
    "Speaking",
    "Grammar",
    "Listening",
    "Reading",
    "Writing",
    "Pronunciation",
    "Vocabulary",
  ]) {
    await expect(page.getByRole("link", { name: new RegExp(`^${area}`) })).toBeVisible();
  }
  await audit(page, "learn hub", /Learning Center/);

  // Grammar: a typed answer and a multiple-choice answer, checked locally.
  await page.getByRole("link", { name: /^Grammar/ }).click();
  await page.getByRole("link", { name: /Imparfait ou passé composé/ }).click();
  await expect(page.getByRole("heading", { name: "Exercises" })).toBeVisible();
  await page.getByRole("button", { name: "Check my answers" }).click();
  await expect(page.getByText(/^0 \/ \d+ correct$/)).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Start guided practice" })).toBeVisible();
  await audit(page, "grammar lesson", /Learning Center/);

  // Reading: all answers right.
  await page.goto("/learn/reading/a2-annonce-colocation");
  await expect(page.getByRole("heading", { name: /Chambre libre/ })).toBeVisible();
  for (const answer of [
    "380 euros, charges comprises",
    "La cuisine et la salle de bains",
    "Parce qu’Inès est allergique aux chats",
    "Envoyer un message avec une courte présentation",
  ]) {
    await page.getByRole("radio", { name: answer }).check();
  }
  await page.getByRole("button", { name: "Check my answers" }).click();
  await expect(page.getByText("4 / 4 correct")).toBeVisible();
  await audit(page, "reading", /Learning Center/);
});

test("test banks: 50 per area, answers and model answers closed until asked", async ({ page }) => {
  await signUpOnboarded(page, "Aline");
  for (const area of ["reading", "listening", "writing"]) {
    await page.goto(`/learn/${area}`);
    await expect(page.getByText("50 activities · Jump to")).toBeVisible();
  }
  // Writing list → jump to C2 → a task with a hidden model answer.
  await page
    .getByRole("navigation", { name: "Jump to a level" })
    .getByRole("link", { name: /^C2/ })
    .click();
  await expect(page).toHaveURL(/#level-C2$/);
  await page.goto("/learn/writing/a1-carte-postale-vacances");
  const model = page.getByTestId("model-answer");
  await expect(model.getByText(/Je suis à Biarritz/)).toBeHidden();
  await model.getByText("Show a model answer").click();
  await expect(model.getByText(/Je suis à Biarritz/)).toBeVisible();
  await expect(
    model.getByText("One possible answer, written for this app.", { exact: false }),
  ).toBeVisible();
  await audit(page, "writing with model answer", /Learning Center/);

  // Reading: the answer key is closed, then shows the right option of each question.
  await page.goto("/learn/reading/a1-carte-postale-nice");
  const key = page.getByTestId("answer-key");
  await expect(key.getByText(/Avec ses parents/)).toBeHidden();
  await key.getByText("Show answers").click();
  await expect(key.getByText(/Avec ses parents/)).toBeVisible();
  await expect(key.getByText(/Au marché aux fleurs/)).toBeVisible();
  await expect(key.getByText("Hide answers")).toBeVisible();
  await audit(page, "reading with answer key", /Learning Center/);
});

test("listening: AI-voiced recording on request, transcript after the answers", async ({
  page,
}) => {
  await signUpOnboarded(page, "Malo");
  await page.goto("/learn/listening/a2-message-repondeur");
  await expect(page.getByText("AI voice · original practice script")).toBeVisible();
  await expect(page.getByText(/Salut, c’est Clara/)).toHaveCount(0);
  await page.getByRole("button", { name: "Load the recording" }).click();
  await expect(page.getByLabel("Recording", { exact: true })).toBeVisible();
  const speech = (await (await page.request.get(`${MOCK}/__speech-requests`)).json()) as {
    input: string;
    voice: string;
  }[];
  expect(speech).toHaveLength(1);
  expect(speech[0]).toMatchObject({ voice: "cedar" });
  expect(speech[0]!.input).toContain("Salut, c’est Clara");

  await page.getByRole("radio", { name: "Samedi vers dix heures" }).check();
  await page.getByRole("radio", { name: "Des boissons" }).check();
  await page.getByRole("radio", { name: "Ils vont au cinéma" }).check();
  await page.getByRole("radio", { name: "Avant vendredi soir" }).check();
  await page.getByRole("button", { name: "Check my answers" }).click();
  await expect(page.getByText("4 / 4 correct")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Transcript" })).toBeVisible();
  await expect(page.getByText(/Salut, c’est Clara/)).toBeVisible();
});

test("vocabulary flashcards schedule each word in the learner's progress", async ({ page }) => {
  const email = await signUpOnboarded(page, "Yann");
  await page.goto("/learn/vocabulary");
  await expect(page.getByText("New word")).toBeVisible();
  const first = (await page.locator('[data-slot="card-title"]').textContent())!.trim();
  await page.getByRole("button", { name: "Show the answer" }).click();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.getByText("1 reviewed")).toBeVisible();
  // "Again" sends the card to the end of this session.
  await page.getByRole("button", { name: "Show the answer" }).click();
  await page.getByRole("button", { name: /^Again/ }).click();
  await expect(page.getByText("2 reviewed")).toBeVisible();
  await audit(page, "flashcards", /Vocabulary/);

  const state = await mockState(page, email);
  expect(state.vocabularyProgress).toHaveLength(2);
  const good = state.vocabularyProgress[0];
  expect(good).toMatchObject({
    repetitions: 1,
    interval_days: 1,
    status: "learning",
    times_correct: 1,
  });
  const dueInDays = (Date.parse(good.due_at) - Date.now()) / 86_400_000;
  expect(dueInDays).toBeGreaterThan(0.9);
  expect(dueInDays).toBeLessThan(1.1);
  expect(state.vocabularyProgress[1]).toMatchObject({ repetitions: 0, times_incorrect: 1 });
  expect(first.length).toBeGreaterThan(0);
});

test("writing: validated feedback on the learner's own words, not stored", async ({
  page,
  request,
}) => {
  const text =
    "Salut Marc ! Je t’invite à mon anniversaire samedi soir chez moi, à vingt heures. On va manger une pizza et danser. Je suis très contente de te voir bientôt.";
  await request.post(`${MOCK}/__writing-output`, {
    data: {
      criteria: [
        {
          index: 0,
          result: "met",
          comment: "Date, time and place are clear.",
          evidence: ["samedi soir chez moi"],
        },
        {
          index: 1,
          result: "met",
          comment: "Invented quote — dropped.",
          evidence: ["On ira au concert"],
        },
        { index: 2, result: "not_met", comment: "You don’t ask Marc to reply.", evidence: [] },
      ],
      corrections: [
        {
          original: "Je suis très contente de te voir bientôt",
          corrected: "Je serai très contente de te voir bientôt",
          explanation: "The party is in the future.",
          category: "conjugation",
          ruleKey: "future.futur_simple",
          confidence: 0.85,
        },
      ],
      strengths: ["Friendly tone."],
      improvements: ["Ask your friend to reply."],
      summary: "A warm, clear invitation.",
    },
  });
  const email = await signUpOnboarded(page, "Lena");
  await page.goto("/learn/writing/a2-invitation-ami");
  await page.getByLabel("Your text").fill(text);
  await expect(page.getByText(/29 words · aim for 60–90/)).toBeVisible();
  await page.getByRole("button", { name: "Get feedback" }).click();

  const criteria = page.getByRole("list", { name: "The task’s criteria" });
  await expect(criteria.getByRole("listitem").nth(0)).toContainText("Done");
  await expect(criteria.getByRole("listitem").nth(1)).toContainText("Not enough to judge");
  await expect(criteria.getByRole("listitem").nth(2)).toContainText("Missing");
  await expect(page.getByText("On ira au concert")).toHaveCount(0);
  await expect(page.getByText("Je serai très contente de te voir bientôt")).toBeVisible();
  await expect(page.getByText("Your text has 29 words; the task asks for 60–90.")).toBeVisible();
  await expect(page.getByText(/not a grade and not an official DELF or DALF result/)).toBeVisible();
  await audit(page, "writing feedback", /Learning Center/);

  const state = await mockState(page, email);
  expect(JSON.stringify(state)).not.toContain("anniversaire samedi soir");
});

test("pronunciation: model voice, and a recording that never leaves the device", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const win = window as unknown as ProviderWindow & { __streams: MediaStream[] };
    win.__streams = [];
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      win.__streams.push(stream);
      return stream;
    };
  });
  await signUpOnboarded(page, "Ines");
  await page.goto("/learn/pronunciation/a1-u-ou");
  // From here on, the only POST allowed is the request for the model voice.
  const uploads: string[] = [];
  page.on("request", (req) => {
    if (req.method() === "POST" && !req.url().endsWith("/api/learn/audio")) uploads.push(req.url());
  });
  await expect(page.getByRole("list", { name: "Minimal pairs" })).toContainText("tu / tout");
  await page.getByRole("button", { name: "Load the recording" }).click();
  await expect(page.getByLabel("Model pronunciation")).toBeVisible();

  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.getByText(/Recording…/)).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.getByLabel("Your recording")).toBeVisible();
  const tracks = await page.evaluate(() =>
    (window as unknown as { __streams: MediaStream[] }).__streams.flatMap((stream) =>
      stream.getTracks().map((track) => track.readyState),
    ),
  );
  expect(tracks.length).toBeGreaterThan(0);
  expect(tracks.every((value) => value === "ended")).toBe(true);
  expect(uploads).toEqual([]);
  await audit(page, "pronunciation", /Learning Center/);
});
