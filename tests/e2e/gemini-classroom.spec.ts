import type { WebSocketRoute } from "@playwright/test";

import { fakeVoiceFile } from "./helpers/fake-voice";
import { expect, test, type Page } from "./helpers/fixtures";

import { EXAM_TURNS, examEvaluationOutput } from "../fixtures/realtime/exam-conversation";
import {
  REPORT_TURN_1,
  REPORT_TURN_2,
  reportFeedbackOutput,
} from "../fixtures/realtime/report-conversation";

import { MOCK, mockState, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * The lesson and the DELF B1 simulation with Google Gemini as the AI
 * provider (`npm run test:e2e:gemini`). Our server mints a locked ephemeral
 * token and writes reports through the local Gemini stand-in
 * (tests/e2e/mock-supabase.mjs); the browser's Live WebSocket is answered by
 * `page.routeWebSocket` following the documented protocol, with SYNTHETIC
 * turns. Nothing reaches Google.
 */
const GEMINI = process.env.E2E_AI_PROVIDER === "gemini";

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${fakeVoiceFile()}`,
      "--autoplay-policy=no-user-gesture-required",
    ],
  },
});

test.beforeEach(async ({ request }, testInfo) => {
  test.skip(!GEMINI, "Gemini provider mode: npm run test:e2e:gemini");
  test.skip(testInfo.project.name !== "desktop-chromium", "Chromium fake media, once");
  await request.post(`${MOCK}/__reset`);
});

const GREETING = "Bonjour ! Je suis ravie de vous entendre. Comment allez-vous ?";

/** 0.3 s of a tone as base64 16-bit PCM at 24 kHz (synthetic teacher audio). */
function tone(): string {
  const rate = 24_000;
  const samples = Math.round(rate * 0.3);
  const buffer = Buffer.alloc(samples * 2);
  for (let index = 0; index < samples; index++) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 330 * index) / rate) * 6000), index * 2);
  }
  return buffer.toString("base64");
}

interface GeminiStandIn {
  setups: unknown[];
  notes: string[];
  audioChunks: number;
  activityEnds: number;
  sockets: number;
  /** The learner says `text` (synthetic transcript, no confidence); the model replies. */
  learner(text: string): void;
}

async function installGemini(page: Page): Promise<GeminiStandIn> {
  let current: WebSocketRoute | null = null;
  const reply = (socket: WebSocketRoute, text: string) => {
    socket.send(
      JSON.stringify({
        serverContent: {
          modelTurn: {
            parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: tone() } }],
          },
          outputTranscription: { text },
        },
      }),
    );
    socket.send(JSON.stringify({ serverContent: { generationComplete: true } }));
    socket.send(JSON.stringify({ serverContent: { turnComplete: true } }));
  };
  const standIn: GeminiStandIn = {
    setups: [],
    notes: [],
    audioChunks: 0,
    activityEnds: 0,
    sockets: 0,
    learner(text) {
      if (!current) throw new Error("no Gemini socket");
      current.send(JSON.stringify({ serverContent: { inputTranscription: { text } } }));
      reply(current, "D’accord, continuez.");
    },
  };
  await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (socket) => {
    standIn.sockets += 1;
    current = socket;
    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw)) as {
        setup?: unknown;
        realtimeInput?: { audio?: unknown; activityEnd?: unknown };
        clientContent?: { turns: { parts: { text: string }[] }[] };
      };
      if (message.setup) {
        standIn.setups.push(message.setup);
        socket.send(JSON.stringify({ setupComplete: {} }));
        return;
      }
      if (message.realtimeInput?.activityEnd) {
        standIn.activityEnds += 1;
        return;
      }
      if (message.realtimeInput?.audio) {
        standIn.audioChunks += 1;
        return;
      }
      if (message.clientContent) {
        const note = message.clientContent.turns.at(-1)?.parts[0]?.text ?? "";
        standIn.notes.push(note);
        reply(socket, standIn.notes.length === 1 ? GREETING : "Très bien.");
      }
    });
  });
  return standIn;
}

async function geminiRequests(page: Page) {
  return (await (await page.request.get(`${MOCK}/__gemini-requests`)).json()) as {
    tokens: {
      uses: number;
      fieldMask: string;
      bidiGenerateContentSetup: {
        model: string;
        generationConfig: { responseModalities: string[] };
        systemInstruction: unknown;
        inputAudioTranscription: { languageCodes: string[] };
      };
    }[];
    generate: {
      model: string;
      body: { generationConfig: { responseJsonSchema: { properties: Record<string, unknown> } } };
    }[];
  };
}

test("a lesson with the Gemini teacher: locked token, live transcript, saved turns, report", async ({
  page,
  request,
}) => {
  await request.post(`${MOCK}/__feedback-output`, { data: reportFeedbackOutput });
  const gemini = await installGemini(page);
  const email = await signUpOnboarded(page, "Lucie");

  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/classroom\/[0-9a-f-]{36}$/);
  const sessionId = page.url().split("/").at(-1)!;

  // Free tier (GEMINI_BILLING unset): learners are told before they speak.
  await expect(page.getByRole("note").filter({ hasText: "free Gemini API tier" })).toBeVisible();
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  expect(audit.violations.map((violation) => violation.id)).toEqual([]);

  const credentials = page.waitForResponse("**/api/realtime/client-secret");
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const body = await (await credentials).text();
  expect(body).toContain('"provider":"gemini"');
  expect(body).toContain("auth_tokens/e2e_");
  expect(body).not.toContain("gemini-e2e-mock");
  expect(body).not.toContain("instruction");

  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText(GREETING);
  gemini.learner(REPORT_TURN_1);
  await expect(log).toContainText(REPORT_TURN_1);
  gemini.learner(REPORT_TURN_2);
  await expect(log).toContainText(REPORT_TURN_2);
  await expect(page.getByText("Transcript saved")).toBeVisible({ timeout: 10_000 });
  // Pronunciation impressions need OpenAI's out-of-band answers: not offered with Gemini.
  await expect(page.getByRole("button", { name: /pronunciation/i })).toHaveCount(0);

  // The server locked the session inside the token; the browser only sent model + resumption.
  const minted = await geminiRequests(page);
  expect(minted.tokens).toHaveLength(1);
  const token = minted.tokens[0]!;
  expect(token.uses).toBe(1);
  expect(token.bidiGenerateContentSetup).toMatchObject({
    model: "models/gemini-3.8-live",
    generationConfig: { responseModalities: ["AUDIO"] },
    inputAudioTranscription: { languageCodes: ["fr"] },
  });
  expect(JSON.stringify(token.bidiGenerateContentSetup.systemInstruction)).toContain("Camille");
  expect(token.fieldMask).toContain("systemInstruction");
  expect(token.fieldMask).toContain("tools");
  expect(gemini.setups).toEqual([{ model: "models/gemini-3.8-live", sessionResumption: {} }]);
  expect(gemini.notes[0]).toMatch(/^\[Classroom note\] /);
  await expect.poll(() => gemini.audioChunks).toBeGreaterThan(0);
  // The learner's turn stays open through pauses; "I've finished" ends it at once.
  const finished = page.getByRole("button", { name: /I’ve finished/ });
  await expect(finished).toBeVisible();
  await finished.click();
  await expect.poll(() => gemini.activityEnds).toBe(1);

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await expect(page.getByRole("link", { name: "See your report" })).toBeVisible({
    timeout: 20_000,
  });

  const state = await mockState(page, email);
  expect(state.sessions[0]).toMatchObject({
    status: "completed",
    realtime_model: "gemini-3.8-live",
  });
  const learnerRows = (
    state.messages as {
      role: string;
      content: string;
      transcription_confidence: number | null;
      low_confidence_spans: unknown;
    }[]
  ).filter((row) => row.role === "student");
  expect(learnerRows.map((row) => row.content)).toEqual([REPORT_TURN_1, REPORT_TURN_2]);
  // Gemini gives no recognition confidence: stored as unknown, never as "clear".
  for (const row of learnerRows) {
    expect(row.transcription_confidence).toBeNull();
    expect(row.low_confidence_spans).toBeNull();
  }

  // The report came from Gemini's structured output, through the same validation.
  const report = (await geminiRequests(page)).generate.at(-1)!;
  expect(report.model).toBe("gemini-3.8-flash");
  expect(Object.keys(report.body.generationConfig.responseJsonSchema.properties)).toContain(
    "summary",
  );
  await page.goto(`/reports/${sessionId}`);
  await expect(page.getByText(reportFeedbackOutput.summary)).toBeVisible();
  // Gemini gives no confidence: real multi-word mistakes are shown, labelled as unverified;
  // invented ones never are.
  await expect(page.getByText(/doesn’t tell us how sure it was/)).toBeVisible();
  await expect(page.getByText("je suis resté", { exact: true })).toBeVisible();
  await expect(page.getByText("j’ai mangé", { exact: true })).toHaveCount(0);
});

test("the privacy page names Google and explains the free tier", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByText("Google (Gemini API)", { exact: true })).toBeVisible();
  await expect(page.getByText(/human reviewers may read it/)).toBeVisible();
});

test("the DALF C2 audio document is read by Gemini text-to-speech", async ({ page }) => {
  await signUpOnboarded(page, "Hugo");
  await page.goto("/exams/dalf_c2");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/);
  const sessionId = page.url().split("/").at(-1)!;
  const origin = new URL(page.url()).origin;

  const response = await page.request.post(`/api/sessions/${sessionId}/exam-audio`, {
    headers: { origin },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("audio/wav");
  const audio = await response.body();
  expect(audio.subarray(0, 4).toString()).toBe("RIFF");

  const speech = (
    (await (await page.request.get(`${MOCK}/__gemini-requests`)).json()) as {
      speech: {
        model: string;
        store: boolean;
        generation_config: { speech_config: { voice: string }[] };
        input: { content: { text: string }[] }[];
      }[];
    }
  ).speech;
  expect(speech).toHaveLength(1);
  expect(speech[0]).toMatchObject({
    model: "gemini-3.8-flash-tts",
    store: false,
    generation_config: { speech_config: [{ voice: "Charon" }] },
  });
  // The script is sent to the TTS model on the server, never to the browser.
  expect(speech[0]!.input[0]!.content[0]!.text.length).toBeGreaterThan(200);
  expect(await page.content()).not.toContain(speech[0]!.input[0]!.content[0]!.text.slice(0, 60));
});

test("a DELF B1 simulation with the Gemini examiner, rated against the grid", async ({
  page,
  request,
}) => {
  await request.post(`${MOCK}/__exam-output`, { data: examEvaluationOutput });
  const gemini = await installGemini(page);
  const email = await signUpOnboarded(page, "Sami");

  await page.goto("/exams/delf_b1");
  await page.getByRole("button", { name: "Start the simulation" }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/);

  await expect(page.getByRole("note").filter({ hasText: "free Gemini API tier" })).toBeVisible();
  await page.clock.install();
  await page.getByRole("button", { name: "Start preparation" }).click();
  await page.getByRole("button", { name: "I’m ready — start the test" }).click();
  await expect(page.getByText("Task 1 of 3")).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => gemini.notes.length).toBeGreaterThan(0);

  const finishTask = page.getByRole("button", { name: "Finish this task" });
  gemini.learner(EXAM_TURNS.entretien_dirige);
  await page.clock.fastForward("02:05");
  await finishTask.click();
  await expect(page.getByText("Task 2 of 3")).toBeVisible();
  await expect
    .poll(() => gemini.notes)
    .toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^\[Classroom note\] .*Task 2 \(Exercice en interaction\) starts now/s,
        ),
      ]),
    );

  gemini.learner(EXAM_TURNS.exercice_interaction);
  await page.clock.fastForward("03:05");
  await finishTask.click();
  await expect(page.getByText("Task 3 of 3")).toBeVisible();

  gemini.learner(EXAM_TURNS.point_de_vue);
  await page.clock.fastForward("05:05");
  await page.getByRole("button", { name: "Finish the test" }).click();
  await expect(page.getByText("DELF B1 simulation complete")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: "View your feedback" })).toBeVisible({
    timeout: 20_000,
  });
  // The examiner never praised or corrected: notes stay neutral.
  expect(gemini.notes.every((note) => !/bravo|très bien|good job/i.test(note))).toBe(true);

  const state = await mockState(page, email);
  expect(state.examEvaluations).toHaveLength(1);
  expect(state.examEvaluations[0]).toMatchObject({
    total_score: null,
    max_score: 25,
    analysis_model: "gemini-3.8-flash",
  });
  const status = Object.fromEntries(
    state.examEvaluations[0].criteria.map((criterion: { key: string; status: string }) => [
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
  const rating = (await geminiRequests(page)).generate.at(-1)!;
  expect(Object.keys(rating.body.generationConfig.responseJsonSchema.properties)).toContain(
    "criteria",
  );
});
