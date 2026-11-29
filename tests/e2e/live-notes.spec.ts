import { expect, test } from "./helpers/fixtures";

import {
  installProvider,
  MOCK,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * Live notes in a real lesson: the finished learner turn (SYNTHETIC events
 * with logprobs, "au" unclear) is sent once for analysis; a note on clearly
 * heard words is shown, a note on the unclear word is dropped, and a turn
 * without logprobs is never sent. No OpenAI call (local stand-in).
 */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
  await request.post(`${MOCK}/__turn-output`, {
    data: {
      issues: [
        {
          original: "Je suis allé",
          corrected: "Je suis allée",
          explanation: "Agree the participle with a feminine subject.",
          category: "agreement",
          ruleKey: "passe_compose.participle_agreement",
          severity: 1,
          confidence: 0.85,
        },
        {
          original: "au marché",
          corrected: "chez le marchand",
          explanation: "Touches a word that was not heard clearly — must be dropped.",
          category: "vocabulary",
          ruleKey: "other",
          severity: 1,
          confidence: 0.9,
        },
      ],
    },
  });
});

test("live notes show clear mistakes only and skip unverified turns", async ({ page }) => {
  await installProvider(page);
  await signUpOnboarded(page, "Lea");
  await page.goto("/dashboard");
  const recommended = page.locator('[data-slot="card"]', { hasText: "Recommended next" });
  await recommended.getByRole("button", { name: "Start lesson" }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText(
    /Je suis allé au.*marché/,
  );

  const assistant = page.getByRole("tab", { name: /Assistant/ });
  await expect(assistant).toContainText("1 live notes", { timeout: 15_000 });
  await assistant.click();
  const notes = page.getByRole("list", { name: "Live notes, newest first" });
  await expect(notes.getByRole("listitem")).toHaveCount(1);
  await expect(notes).toContainText("Je suis allée");
  await expect(notes).toContainText("Past participle agreement");
  await expect(page.getByText("chez le marchand")).toHaveCount(0);

  // A finished turn without logprobs: counted, never sent.
  await page.evaluate(() =>
    (window as unknown as ProviderWindow).__provider.emit([
      {
        type: "input_audio_buffer.speech_started",
        event_id: "u1",
        item_id: "item_u1",
        audio_start_ms: 9000,
      },
      {
        type: "conversation.item.input_audio_transcription.completed",
        event_id: "u2",
        item_id: "item_u1",
        content_index: 0,
        transcript: "Ensuite nous avons mangé une crêpe délicieuse.",
        usage: { type: "duration", seconds: 3 },
      },
    ]),
  );
  await expect(
    page.getByText(/1 sentence wasn’t checked: the speech recognition gave no confidence/),
  ).toBeVisible();

  const requests = (await (await page.request.get(`${MOCK}/__turn-requests`)).json()) as {
    input: string;
    store: boolean;
    reasoning: { effort: string };
  }[];
  expect(requests).toHaveLength(1);
  expect(requests[0]!.input).toContain("Learner: Je suis allé ⟦au⟧ marché");
  expect(requests[0]!.input).toContain("Teacher: Bonjour Marie ! Qu’avez-vous fait ce week-end ?");
  expect(requests[0]).toMatchObject({ store: false, reasoning: { effort: "minimal" } });
});
