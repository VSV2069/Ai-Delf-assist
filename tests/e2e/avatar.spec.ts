import { expect, test } from "./helpers/fixtures";

import {
  installProvider,
  MOCK,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/** Day 11: the built-in 3D teacher renders with WebGL and lip-syncs to the teacher's voice. */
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

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

test("the animated 3D teacher is labelled honestly and its mouth follows the voice", async ({
  page,
}) => {
  await installProvider(page);
  await signUpOnboarded(page, "Nora");
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText("Bonjour Marie");

  const avatar = page.locator('[data-avatar="three_d"]');
  await expect(avatar).toHaveAttribute("data-ready", "true", { timeout: 15_000 });
  await expect(avatar.locator("canvas")).toBeVisible();
  await expect(page.getByTestId("avatar-label")).toHaveText("Animated 3D teacher");

  // The mouth opens and closes with the (synthetic, pulsing) teacher voice.
  const samples: number[] = [];
  for (let index = 0; index < 25; index++) {
    samples.push(Number((await avatar.getAttribute("data-mouth")) ?? "0"));
    await page.waitForTimeout(80);
  }
  expect(Math.max(...samples)).toBeGreaterThan(0.1);
  expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.1);

  // Only the microphone ever reaches the provider; nothing about the avatar is sent.
  const kinds = await page.evaluate(
    () => (window as unknown as ProviderWindow).__provider.trackKinds,
  );
  expect(kinds).toEqual(["audio"]);

  await page.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await expect(page.getByRole("link", { name: "See your report" })).toBeVisible();
  await expect(page.locator('[data-avatar="three_d"] canvas')).toHaveCount(0);
});
