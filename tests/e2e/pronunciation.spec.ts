import { expect, test } from "./helpers/fixtures";

import {
  installProvider,
  MOCK,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * Pronunciation impressions in a real lesson: the request goes out of band
 * (text only, outside the conversation) to the loopback provider, which
 * answers with SYNTHETIC JSON; observations about words the learner never
 * said are dropped, nothing is spoken or added to the transcript, and the
 * result is labelled as the teacher's impression. No OpenAI call.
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

const reply = JSON.stringify({
  observations: [
    { word: "marché", focus: "e_sounds", tip: "Close the é: smile slightly, as in « café »." },
    { word: "boulangerie", focus: "u_ou", tip: "Never said — must be dropped." },
  ],
  overall: "You are easy to understand.",
});

test("pronunciation impressions come out of band, labelled and validated", async ({ page }) => {
  await installProvider(page, undefined, { outOfBandReply: reply });
  await signUpOnboarded(page, "Theo");
  await page.goto("/dashboard");
  const recommended = page.locator('[data-slot="card"]', { hasText: "Recommended next" });
  await recommended.getByRole("button", { name: "Start lesson" }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  const log = page.getByRole("log", { name: "Lesson transcript" });
  await expect(log).toContainText(/Je suis allé au.*marché/);

  await page.getByRole("tab", { name: /Assistant/ }).click();
  const ask = page.getByRole("button", { name: "How is my pronunciation?" });
  // One answer is not enough to listen to.
  await expect(ask).toBeDisabled();
  await expect(page.getByText("Answer 2 questions first")).toBeVisible();

  await page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.emit([
      {
        type: "input_audio_buffer.speech_started",
        event_id: "p1",
        item_id: "item_p1",
        audio_start_ms: 9000,
      },
      {
        type: "conversation.item.input_audio_transcription.completed",
        event_id: "p2",
        item_id: "item_p1",
        content_index: 0,
        transcript: "Après, nous avons pris un café.",
        usage: { type: "duration", seconds: 2 },
      },
    ]),
  );
  await expect(ask).toBeEnabled();
  await ask.click();

  const impressions = page.getByRole("list", { name: "Pronunciation impressions" });
  await expect(impressions.getByRole("listitem")).toHaveCount(1);
  await expect(impressions).toContainText("marché");
  await expect(impressions).toContainText("é, è and e");
  await expect(page.getByText("boulangerie")).toHaveCount(0);
  await expect(page.getByText("You are easy to understand.")).toBeVisible();
  await expect(
    page.getByText(/teacher’s impression from listening to you — not a measured score/),
  ).toBeVisible();

  // The request was out of band and text-only; nothing joined the conversation.
  const sent = await page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.received
      .map((entry) => entry.event as { type: string; response?: Record<string, unknown> })
      .filter((event) => event.type === "response.create" && event.response),
  );
  expect(sent).toHaveLength(1);
  expect(sent[0]!.response).toMatchObject({
    conversation: "none",
    output_modalities: ["text"],
    metadata: { purpose: "pronunciation_review" },
  });
  await page.getByRole("tab", { name: "Transcript" }).click();
  // Greeting, the fixture answer and the second answer — no out-of-band text.
  await expect(log.getByRole("listitem")).toHaveCount(3);
  await expect(log).not.toContainText("observations");
});
