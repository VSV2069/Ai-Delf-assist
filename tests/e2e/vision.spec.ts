import { expect, test, type Page } from "./helpers/fixtures";

import {
  installProvider,
  MOCK,
  mockState,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/**
 * On-device camera observations with the real MediaPipe Face Landmarker in a
 * worker. Chromium's fake camera shows a synthetic test pattern (no face), so
 * the honest result is "outside the frame". Only with consent; nothing but
 * the model and Wasm (from our own origin) is fetched; only aggregate shares
 * are stored; the video track never reaches the AI provider.
 */
test.use({
  permissions: ["microphone", "camera"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

async function joinPractice(page: Page) {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText(
    /Je suis allé au.*marché/,
  );
}

test("without consent the camera is only a self-view", async ({ page }) => {
  await installProvider(page);
  await signUpOnboarded(page, "Lina");
  await joinPractice(page);
  const controls = page.getByRole("toolbar", { name: "Lesson controls" });
  await controls.getByRole("button", { name: "Camera", exact: true }).click();
  await expect(page.getByLabel("Your camera preview, visible only to you")).toBeVisible();
  await expect(page.getByText(/Camera observations/)).toHaveCount(0);
});

test("with consent, observations run on the device and only shares are stored", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const offOrigin: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const local = ["127.0.0.1", "localhost"].includes(url.hostname);
    if (!local && url.hostname !== "api.openai.com") offOrigin.push(url.href);
  });
  const assets: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/vendor/mediapipe/")) assets.push(new URL(request.url()).pathname);
  });

  await installProvider(page);
  const email = await signUpOnboarded(page, "Omar");
  await page.goto("/settings");
  const consent = page.getByRole("switch", { name: "Camera observations" });
  await consent.click();
  await expect(consent).toBeChecked();
  await page.getByRole("button", { name: "Save privacy settings" }).click();
  await expect(page.getByText("Privacy settings saved")).toBeVisible();

  await joinPractice(page);
  const controls = page.getByRole("toolbar", { name: "Lesson controls" });
  await controls.getByRole("button", { name: "Camera", exact: true }).click();
  await expect(
    page.getByText(
      "Camera observations on — measured on this device only, never used for any score.",
    ),
  ).toBeVisible({ timeout: 60_000 });

  // The instant off switch, then back on.
  await page.getByRole("button", { name: "Turn off" }).click();
  await expect(page.getByText("Camera observations are off for this lesson.")).toBeVisible();
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText(/Camera observations on —/)).toBeVisible({ timeout: 60_000 });

  // Let it sample for a while (2 per second; a summary needs 20).
  await page.waitForTimeout(13_000);
  await controls.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await expect(page.getByRole("link", { name: "See your report" })).toBeVisible();

  const state = await mockState(page, email);
  const stored = state.analytics[0].vision_observations;
  expect(stored).toMatchObject({ version: 1, inFramePercent: 0 });
  expect(stored.measuredSeconds).toBeGreaterThanOrEqual(10);
  expect(Object.keys(stored).sort()).toEqual([
    "awayFromScreenPercent",
    "inFramePercent",
    "measuredSeconds",
    "mouthMovementWhileSpeakingPercent",
    "partlyOutPercent",
    "version",
  ]);

  // The camera never reached the provider; assets came from our own origin only.
  const kinds = await page.evaluate(
    () => (window as unknown as ProviderWindow).__provider.trackKinds,
  );
  expect(kinds).toEqual(["audio"]);
  expect(offOrigin).toEqual([]);
  expect(assets).toEqual(
    expect.arrayContaining([
      "/vendor/mediapipe/face_landmarker.task",
      expect.stringMatching(/^\/vendor\/mediapipe\/wasm\/vision_wasm_(module_)?internal\.js$/),
    ]),
  );
});
