import { expect, test } from "./helpers/fixtures";

import {
  installProvider,
  MOCK,
  signUpOnboarded,
  type ProviderWindow,
} from "./helpers/realtime-provider";

/** Day 10: subtitles, assistant panel, shortcuts, mobile swipe; voice only (no camera). */
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

async function joinPractice(page: import("@playwright/test").Page, name: string) {
  await installProvider(page);
  await signUpOnboarded(page, name);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText(
    /Je suis allé au.*marché/,
  );
}

const trackStates = (page: import("@playwright/test").Page, kind: "audio" | "video") =>
  page.evaluate(
    (wanted) =>
      (window as unknown as ProviderWindow).__streams.flatMap((stream) =>
        stream
          .getTracks()
          .filter((track) => track.kind === wanted)
          .map((track) => track.readyState),
      ),
    kind,
  );

test("voice only: no camera control, no camera request, only the microphone is sent", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const requests: unknown[] = [];
    (window as unknown as { __mediaRequests: unknown[] }).__mediaRequests = requests;
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      requests.push(constraints);
      return original(constraints);
    };
  });
  await joinPractice(page, "Chloe");
  const controls = page.getByRole("toolbar", { name: "Lesson controls" });
  await expect(controls.getByRole("button", { name: /camera/i })).toHaveCount(0);
  const requests = await page.evaluate(
    () => (window as unknown as { __mediaRequests: { video?: unknown }[] }).__mediaRequests,
  );
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((constraints) => !constraints.video)).toBe(true);
  const kinds = await page.evaluate(
    () => (window as unknown as ProviderWindow).__provider.trackKinds,
  );
  expect(kinds).toEqual(["audio"]);

  await controls.getByRole("button", { name: "End lesson" }).click();
  await expect(page.getByText("Lesson finished — bravo !")).toBeVisible();
  await expect(page.getByRole("link", { name: "See your report" })).toBeVisible();
  expect((await trackStates(page, "audio")).every((state) => state === "ended")).toBe(true);
});

test("subtitles, the assistant panel and keyboard shortcuts", async ({ page, isMobile }) => {
  test.skip(isMobile, "Keyboard shortcuts are a desktop feature.");
  await joinPractice(page, "Hugo");

  await expect(page.getByTestId("subtitles")).toContainText("Qu’avez-vous fait ce week-end ?");
  await page.keyboard.press("t");
  await expect(page.getByTestId("subtitles")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Subtitles" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Unmute" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Mute" })).toBeVisible();

  await page.keyboard.press("?");
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Ask to repeat the question");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // "R" asks the teacher to repeat (a steering note reaches the provider).
  await page.keyboard.press("r");
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as ProviderWindow).__provider.received.some(
          (entry) =>
            entry.event.type === "conversation.item.create" && entry.event.item?.role === "system",
        ),
      ),
    )
    .toBe(true);

  await page.getByRole("tab", { name: "Assistant" }).click();
  await expect(page.getByText("Your speaking (live)")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Not heard clearly" })).toBeVisible();
  const unclear = page.getByRole("tabpanel").getByText("au", { exact: true });
  await expect(unclear).toBeVisible();
  await expect(page.getByText(/never counted as mistakes/)).toBeVisible();
  // The transcript log stays mounted (hidden) while the assistant tab is open.
  await expect(
    page.getByRole("log", { name: "Lesson transcript", includeHidden: true }),
  ).toHaveCount(1);
});

test("on phones, swiping the panel switches between transcript and assistant", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Swipe is a touch feature.");
  await joinPractice(page, "Ines");
  const panel = page.getByRole("tabpanel");
  const box = (await panel.boundingBox())!;
  const y = box.y + 40;
  const swipe = async (fromX: number, toX: number) => {
    await panel.dispatchEvent("pointerdown", {
      pointerType: "touch",
      clientX: fromX,
      clientY: y,
      bubbles: true,
    });
    await panel.dispatchEvent("pointerup", {
      pointerType: "touch",
      clientX: toX,
      clientY: y + 5,
      bubbles: true,
    });
  };
  await swipe(box.x + box.width - 20, box.x + 20);
  await expect(page.getByRole("tab", { name: "Assistant" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByText("Your speaking (live)")).toBeVisible();
  await swipe(box.x + 20, box.x + box.width - 20);
  await expect(page.getByRole("tab", { name: "Transcript" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  // Controls stay reachable at the bottom of the screen.
  await expect(page.getByRole("button", { name: "End lesson" })).toBeInViewport();
});
