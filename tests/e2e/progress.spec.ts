import { expect, test, type Page } from "./helpers/fixtures";

import { MOCK, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * Progress page from stored data only: SYNTHETIC finished sessions (with the
 * analytics the classroom measures), validated reports and mistakes are
 * seeded in the local stand-in; the page summarises and charts them, with a
 * keyboard-readable chart and a table view for every value.
 */
test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

async function audit(page: Page, label: string) {
  await expect(page).toHaveTitle(/Progress/);
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  expect(
    results.violations.map(
      (violation) =>
        `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(" | ")}`,
    ),
    label,
  ).toEqual([]);
}

test("a new learner sees where the charts will come from", async ({ page }) => {
  await signUpOnboarded(page, "Ada");
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Your progress", level: 1 })).toBeVisible();
  await expect(page.getByText("No sessions yet")).toBeVisible();
  await audit(page, "progress empty");
});

test("stored sessions, reports and mistakes become tiles, charts and tables", async ({ page }) => {
  const email = await signUpOnboarded(page, "Bea");
  const bands = (band: string) => ({
    fluency: band,
    grammar: band,
    vocabulary: "at_level",
    coherence: "insufficient_evidence",
    interaction: band,
  });
  await page.request.post(`${MOCK}/__seed-progress`, {
    data: {
      email,
      sessions: [
        {
          days_ago: 10,
          student_ms: 60_000,
          teacher_ms: 90_000,
          wpm: 70,
          latency_ms: 3400,
          bands: bands("below_level"),
        },
        { days_ago: 3, student_ms: 120_000, teacher_ms: 120_000, wpm: 85, latency_ms: 2600 },
        {
          days_ago: 1,
          student_ms: 180_000,
          teacher_ms: 120_000,
          wpm: 92,
          latency_ms: 2100,
          bands: bands("at_level"),
        },
      ],
    },
  });
  await page.request.post(`${MOCK}/__seed-mistakes`, {
    data: {
      email,
      mistakes: [
        {
          rule_key: "negation.ne_pas",
          days_ago: 1,
          original_text: "je sais pas",
          corrected_text: "je ne sais pas",
        },
        {
          rule_key: "negation.ne_pas",
          days_ago: 4,
          original_text: "c’est pas",
          corrected_text: "ce n’est pas",
        },
        {
          rule_key: "gender.nouns",
          days_ago: 20,
          original_text: "le table",
          corrected_text: "la table",
        },
      ],
    },
  });

  await page.goto("/dashboard");
  // The dashboard shows the latest validated report's skills and links to the progress page.
  const performance = page.locator('[data-slot="card"]', { hasText: "Performance" });
  await expect(performance.getByText(/From your latest lesson report/)).toBeVisible();
  await expect(performance.getByRole("listitem").filter({ hasText: "Fluency" })).toContainText(
    "At your level",
  );
  await expect(performance.getByRole("link", { name: "See your progress" })).toHaveAttribute(
    "href",
    "/progress",
  );
  await page
    .getByRole("navigation", { name: "App" })
    .filter({ visible: true })
    .getByRole("link", { name: "Progress" })
    .click();
  await expect(page).toHaveURL("/progress");

  const tiles = page.getByRole("definition");
  await expect(page.getByText("Sessions (last 4 months)")).toBeVisible();
  await expect(tiles.filter({ hasText: /^3$/ })).toHaveCount(1);
  await expect(tiles.filter({ hasText: "6 min" })).toHaveCount(1);
  await expect(tiles.filter({ hasText: "82 wpm" })).toHaveCount(1);
  await expect(page.getByText("1 more than the 2 weeks before")).toBeVisible();

  // Keyboard: one tab stop per chart, arrows read each value aloud.
  const pace = page.getByRole("group", { name: /^Speaking pace \(wpm\)/ });
  await pace.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[aria-live=polite]").filter({ hasText: /: 70 wpm$/ })).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("[aria-live=polite]").filter({ hasText: /: 85 wpm$/ })).toHaveCount(1);

  // Every value is also in a table.
  const paceCard = page.locator('[data-slot="card"]', {
    hasText: "Words per minute while you speak",
  });
  await paceCard.getByText("Show as table").click();
  const rows = paceCard.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(3)).toContainText("92");

  const share = page.locator('[data-slot="card"]', {
    hasText: "How much of the speaking time was yours",
  });
  await expect(share.getByText("Aim: 60 %")).toBeVisible();

  const skills = page.getByRole("region", { name: "Skills over your last reports" });
  await expect(skills.getByRole("columnheader")).toHaveCount(3);
  await expect(skills.getByRole("row", { name: /Fluency/ })).toContainText("Below");
  await expect(skills.getByRole("row", { name: /Fluency/ })).toContainText("At level");
  await expect(skills.getByRole("row", { name: /Coherence/ })).toContainText("Not enough to judge");
  await audit(page, "progress");
});
