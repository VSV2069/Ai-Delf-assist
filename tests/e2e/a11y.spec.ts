import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";
import {
  reportFeedbackOutput,
  reportLearnerEvents,
} from "../fixtures/realtime/report-conversation";

import { installProvider, MOCK, PASSWORD, signUpOnboarded } from "./helpers/realtime-provider";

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
  await expect(page).toHaveTitle(/Report/);
  await expectAccessible(page, "report");
});

test("public, sign-in and error screens have no WCAG A/AA violations", async ({ page }) => {
  const screens: [string, RegExp][] = [
    ["/", /DELF/],
    ["/privacy", /Privacy/],
    ["/terms", /Terms/],
    ["/sign-in", /Sign in/],
    ["/sign-up", /Create/],
    ["/forgot-password", /password/i],
    ["/this-page-does-not-exist", /not found/i],
  ];
  for (const [path, title] of screens) {
    await page.goto(path);
    await expect(page, path).toHaveTitle(title);
    await expectAccessible(page, path);
  }
});

test("onboarding and settings have no WCAG A/AA violations", async ({ page, request }) => {
  const email = `a11y-${Date.now()}@example.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill("Ada");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(page).toHaveTitle(/./);
  await expectAccessible(page, "onboarding");

  await request.post(`${MOCK}/__onboard`, { data: { email } });
  await page.goto("/settings");
  await expect(page).toHaveTitle(/Settings/);
  await expectAccessible(page, "settings");
});

test("the admin console has no WCAG A/AA violations", async ({ page, context, request }) => {
  const email = await signUpOnboarded(page, "Admin");
  await request.post(`${MOCK}/__make-admin`, { data: { email } });
  // The admin claim arrives with a fresh session.
  await context.clearCookies();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  for (const path of ["/admin", "/admin/users", "/admin/content", "/admin/audit"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }), path).toBeVisible();
    await expect(page, path).toHaveTitle(/Admin/);
    await expectAccessible(page, path);
  }
});
