import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/fixtures";

import { MOCK, signUpOnboarded } from "./helpers/realtime-provider";

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

test("the Exam Center lists every level, explains the B1 format and stays accessible", async ({
  page,
}) => {
  await signUpOnboarded(page, "Lena");
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Open the Exam Center" }).click();
  await expect(page).toHaveURL(/\/exams$/);
  await expect(page.getByRole("heading", { level: 1, name: "Exam Center" })).toBeVisible();
  await expect(page.getByText(/not an official DELF or DALF result/)).toBeVisible();

  for (const name of ["DELF A1", "DELF A2", "DELF B1", "DELF B2", "DALF C1", "DALF C2"]) {
    await expect(page.getByText(name, { exact: true })).toBeVisible();
  }
  await expect(page.getByText("No simulations yet")).toBeVisible();

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);

  await page.getByRole("link", { name: /See the format of the DELF B1/ }).click();
  await expect(page).toHaveURL(/\/exams\/delf_b1$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("DELF B1 — speaking test");
  await expect(page.getByText("Task 3 — Expressing a point of view")).toBeVisible();
  await expect(page.getByText(/not yet checked against the official documents/)).toBeVisible();
  await expect(page.getByRole("table", { name: /Scoring criteria/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start the simulation" })).toBeEnabled();
  await expect(page).toHaveTitle(/DELF B1 speaking test/);

  const formatResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  expect(formatResults.violations.map((violation) => violation.id)).toEqual([]);

  await page.goto("/exams/delf_z9");
  await expect(
    page.getByRole("heading", { level: 1, name: "This page doesn’t exist." }),
  ).toBeVisible();
});
