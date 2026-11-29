import { expect, test, type Page } from "./helpers/fixtures";

import { installProvider, MOCK, mockState, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * Weakness tracker: SYNTHETIC past mistakes (as validated reports store them)
 * are grouped by rule and compared over two-week windows; each rule offers
 * targeted practice — its grammar lesson when one exists, or a conversation
 * focused on the rule, which reaches the teacher's server-composed
 * instructions. No OpenAI call (local stand-in).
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

async function audit(page: Page, label: string) {
  // Metadata streams in after navigation; audit once the real title is there.
  await expect(page).toHaveTitle(/Review mistakes/);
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

const mistake = (
  rule_key: string,
  days_ago: number,
  original_text: string,
  corrected_text: string,
) => ({
  rule_key,
  days_ago,
  original_text,
  corrected_text,
  category: "conjugation",
  explanation: "Synthetic explanation.",
});

test("an empty history explains where mistakes come from", async ({ page }) => {
  await signUpOnboarded(page, "Remi");
  await page.goto("/mistakes");
  await expect(page.getByRole("heading", { name: "Review your mistakes", level: 1 })).toBeVisible();
  await expect(page.getByText("No mistakes recorded yet")).toBeVisible();
  await audit(page, "mistakes empty");
});

test("mistakes are grouped by rule with trends and targeted practice", async ({ page }) => {
  await installProvider(page);
  const email = await signUpOnboarded(page, "Nina");
  await page.request.post(`${MOCK}/__seed-mistakes`, {
    data: {
      email,
      mistakes: [
        mistake("imparfait_vs_passe_compose", 1, "quand j’étais petit, je suis allé", "j’allais"),
        mistake("imparfait_vs_passe_compose", 3, "il faisait beau et nous sommes sortis", "x"),
        mistake("imparfait_vs_passe_compose", 6, "quand j’étais petit, je suis allé", "j’allais"),
        mistake("passe_compose.auxiliary_etre", 2, "j’ai resté", "je suis resté"),
        mistake("passe_compose.auxiliary_etre", 16, "j’ai allé", "je suis allé"),
        mistake("passe_compose.auxiliary_etre", 18, "j’ai venu", "je suis venu"),
        mistake("passe_compose.auxiliary_etre", 20, "j’ai tombé", "je suis tombé"),
        mistake("other.vocabulary", 30, "une librairie", "une bibliothèque"),
      ],
    },
  });

  // The dashboard links to the tracker.
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Review your mistakes" }).click();
  await expect(page).toHaveURL("/mistakes");
  await expect(
    page.getByText("8 mistakes in the last 90 days, across 3 grammar points."),
  ).toBeVisible();

  const workOn = page.getByRole("region", { name: /Work on these/ });
  const recurring = workOn
    .getByRole("listitem")
    .filter({ hasText: "Imparfait vs passé composé" })
    .first();
  await expect(recurring.getByText("Keeps coming back")).toBeVisible();
  await expect(recurring.getByText("3 times in the last 2 weeks")).toBeVisible();
  // The same wording is shown once.
  await expect(recurring.getByText("quand j’étais petit, je suis allé")).toHaveCount(1);
  await expect(
    recurring.getByRole("button", { name: "Lesson: Imparfait ou passé composé ?" }),
  ).toBeVisible();

  const improving = page.getByRole("region", { name: /Getting better/ });
  await expect(improving).toContainText("Passé composé — être or avoir");
  await expect(improving).toContainText("once in the last 2 weeks (3 times the 2 weeks before)");

  const old = page.getByRole("region", { name: /Not seen recently/ });
  await expect(old).toContainText("Other — vocabulary");
  await expect(old).toContainText("there’s no targeted practice");
  await audit(page, "mistakes");

  // Targeted practice: a conversation focused on the rule.
  await improving.getByRole("button", { name: "Practise in conversation" }).click();
  await expect(page).toHaveURL(/\/classroom\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Practice: Passé composé — être or avoir",
  );
  const state = await mockState(page, email);
  expect(state.sessions.at(-1)).toMatchObject({
    kind: "practice",
    focus_rule_key: "passe_compose.auxiliary_etre",
  });

  await page.getByRole("button", { name: "Join the lesson" }).click();
  await expect(page.getByText("Live", { exact: true })).toBeVisible();
  const minted = (await (await page.request.get(`${MOCK}/__openai-requests`)).json()) as {
    session: { instructions: string };
  }[];
  expect(minted.at(-1)!.session.instructions).toContain(
    "## Activity: targeted practice — Passé composé — être or avoir",
  );
});
