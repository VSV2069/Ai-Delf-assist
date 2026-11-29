import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { greetingEvents } from "../fixtures/realtime/conversation";
import {
  reportFeedbackOutput,
  reportLearnerEvents,
} from "../fixtures/realtime/report-conversation";

import { installProvider, MOCK, signUpOnboarded } from "./helpers/realtime-provider";

/** Automated WCAG 2.1 A/AA checks (axe-core) on the main learner screens. */
test.use({
  permissions: ["microphone", "camera"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
  await request.post(`${MOCK}/__feedback-output`, { data: reportFeedbackOutput });
});

async function expectAccessible(page: Page, context: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    // Next.js dev-only overlay is not part of the product.
    .exclude("nextjs-portal")
    .analyze();
  const summary = results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(" "))
        .join(" | ")}`,
  );
  expect(summary, context).toEqual([]);
}

test("dashboard, classroom (pre-join, live, assistant) and report have no WCAG A/AA violations", async ({
  page,
}) => {
  await installProvider(page, { greeting: greetingEvents, learnerTurn: reportLearnerEvents });
  await signUpOnboarded(page, "Alice");

  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectAccessible(page, "dashboard");

  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByRole("button", { name: "Join the lesson" })).toBeVisible();
  await expectAccessible(page, "classroom pre-join");

  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByRole("log", { name: "Lesson transcript" })).toContainText("Dimanche");
  await page
    .getByRole("toolbar", { name: "Lesson controls" })
    .getByRole("button", { name: "Camera", exact: true })
    .click();
  await expect(page.getByLabel("Your camera preview, visible only to you")).toBeVisible();
  await expectAccessible(page, "classroom live");

  await page.getByRole("tab", { name: "Assistant" }).click();
  await expectAccessible(page, "classroom assistant");

  await page.getByRole("button", { name: "End lesson" }).click();
  await page.getByRole("link", { name: "See your report" }).click();
  await expect(page.getByText("Keep working on it")).toBeVisible();
  // Metadata streams in after navigation; the page must end up with a real title.
  await expect(page).toHaveTitle(/Lesson report/);
  await expectAccessible(page, "report");
});
