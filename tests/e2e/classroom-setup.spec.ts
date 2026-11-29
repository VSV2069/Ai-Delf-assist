import { expect, test } from "./helpers/fixtures";

const MOCK = "http://127.0.0.1:54399";
const PASSWORD = "Bonjour2026";

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

test.use({
  // Chromium's synthetic microphone (a beep tone) with the permission granted.
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

async function signUpOnboarded(page: import("@playwright/test").Page, name: string) {
  const email = `${name.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.request.post(`${MOCK}/__onboard`, { data: { email } });
  return email;
}

test("the microphone check hears the (fake) microphone and releases it", async ({ page }) => {
  // Record every stream the page opens, to check it is released afterwards.
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    const streams: MediaStream[] = [];
    (window as unknown as { __streams: MediaStream[] }).__streams = streams;
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      streams.push(stream);
      return stream;
    };
  });
  await signUpOnboarded(page, "Lucie");
  await page.goto("/settings");

  const card = page.locator("#microphone");
  await card.scrollIntoViewIfNeeded();
  await card.getByRole("button", { name: "Test microphone" }).click();
  await expect(card.getByText(/Listening/)).toBeVisible();
  await expect(card.getByText("Permission: Allowed")).toBeVisible();
  await expect(card.getByText("We can hear you")).toBeVisible({ timeout: 10_000 });

  // The stream is stopped after the test: every captured track has ended.
  const trackStates = await page.evaluate(() =>
    (window as unknown as { __streams: MediaStream[] }).__streams.flatMap((stream) =>
      stream.getTracks().map((track) => track.readyState),
    ),
  );
  expect(trackStates.length).toBeGreaterThan(0);
  expect(trackStates.every((state) => state === "ended")).toBe(true);
  await expect(card.getByRole("button", { name: "Test again" })).toBeVisible();
});

test.describe("without microphone permission", () => {
  test.use({ permissions: [] });

  test("a blocked microphone explains how to fix it", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException("Permission denied", "NotAllowedError");
      };
    });
    await signUpOnboarded(page, "Hugo");
    await page.goto("/settings");

    const card = page.locator("#microphone");
    await card.scrollIntoViewIfNeeded();
    await card.getByRole("button", { name: "Test microphone" }).click();
    await expect(card.getByRole("alert")).toContainText("Microphone access is blocked");
    await expect(card.getByRole("alert")).toContainText("site settings");
    await expect(card.getByText("Permission: Blocked")).toBeVisible();
    await expect(card.getByRole("button", { name: "Test again" })).toBeVisible();
  });
});

test("a rejected OpenAI key is reported as a configuration problem, never faked", async ({
  page,
  request,
  baseURL,
}) => {
  await request.post(`${MOCK}/__openai-mode`, { data: { mode: "unauthorized" } });
  await signUpOnboarded(page, "Paul");
  await page.goto("/dashboard");

  const origin = new URL(baseURL!).origin;
  const created = await page.request.post("/api/sessions", {
    headers: { origin },
    data: { kind: "practice", topic: "le cinéma" },
  });
  expect(created.status()).toBe(201);
  const { session } = await created.json();
  expect(session).toMatchObject({ status: "created", kind: "practice" });

  const secret = await page.request.post("/api/realtime/client-secret", {
    headers: { origin },
    data: { sessionId: session.id },
  });
  expect(secret.status()).toBe(503);
  expect(secret.headers()["cache-control"]).toBe("no-store");
  expect(await secret.json()).toEqual({
    error: {
      code: "NOT_CONFIGURED",
      message: "The voice service is not configured correctly.",
    },
  });

  // The classroom shows the same honest state instead of a simulated teacher.
  await page.goto(`/classroom/${session.id}`);
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByText("The AI teacher isn’t available on this deployment")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0);

  // Cross-site requests are refused before anything else happens.
  const foreign = await page.request.post("/api/realtime/client-secret", {
    headers: { origin: "https://evil.example" },
    data: { sessionId: session.id },
  });
  expect(foreign.status()).toBe(403);
});
