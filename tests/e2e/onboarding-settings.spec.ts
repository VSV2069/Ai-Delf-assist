import { expect, test, type Page } from "./helpers/fixtures";

const MOCK = "http://127.0.0.1:54399";
const PASSWORD = "Bonjour2026";

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
}

async function signUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
}

async function continueTo(page: Page, heading: string) {
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
}

test("onboarding completion saves the profile and opens the dashboard", async ({
  page,
  request,
}) => {
  const email = uniqueEmail("onboard");
  await signUp(page, "Marie", email);

  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByRole("radio", { name: /A2 · Waystage/ }).click();
  await continueTo(page, "Which level do you want to reach?");
  // Suggested target: one level up, already selected; lower levels are not offered.
  await expect(page.getByRole("radio", { name: /B1 · Threshold/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /A1 · Breakthrough/ })).toHaveCount(0);
  await continueTo(page, "What is your main goal?");
  await page.getByRole("radio", { name: "Pass a DELF exam" }).click();
  await expect(page.getByLabel("Exam date (optional)")).toBeVisible();
  await continueTo(page, "How much do you want to practise?");
  await page.getByRole("radio", { name: /Regular/ }).click();
  await continueTo(page, "What do you find hardest?");
  await page.getByRole("radio", { name: "Grammar and verb tenses" }).click();
  await continueTo(page, "Which conversations do you prefer?");
  await page.getByRole("radio", { name: "Casual everyday conversation" }).click();
  await continueTo(page, "Ready to meet your teacher?");

  await expect(page.getByText("Pass a DELF exam")).toBeVisible();
  await page.getByRole("button", { name: "Edit current level" }).click();
  await expect(page.getByRole("radio", { name: /A2 · Waystage/ })).toBeChecked();
  for (const heading of [
    "Which level do you want to reach?",
    "What is your main goal?",
    "How much do you want to practise?",
    "What do you find hardest?",
    "Which conversations do you prefer?",
    "Ready to meet your teacher?",
  ]) {
    await continueTo(page, heading);
  }

  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Marie" })).toBeVisible();
  await expect(page.getByText("A2 → B1")).toBeVisible();
  await expect(page.getByText("Raconter son week-end")).toBeVisible();
  await expect(page.getByText("No sessions yet")).toBeVisible();

  const state = await (
    await request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)
  ).json();
  expect(state.profile).toMatchObject({ current_level: "A2", target_level: "B1" });
  expect(state.profile.onboarding_completed_at).toBeTruthy();
  expect(state.goals[0]).toMatchObject({
    objective: "delf_exam",
    intensity: "regular",
    weekly_minutes_goal: 120,
  });
  expect(state.preferences.conversation_style).toBe("casual");

  // Onboarding is not shown again.
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("settings persist privacy choices and the learning profile", async ({ page, request }) => {
  const email = uniqueEmail("settings");
  await signUp(page, "Bruno", email);
  await request.post(`${MOCK}/__onboard`, { data: { email } });

  await page.goto("/settings");
  const transcripts = page.getByRole("switch", { name: "Keep conversation transcripts" });
  await expect(transcripts).toBeChecked();
  await transcripts.click();
  await page.getByLabel("Delete transcripts automatically after").selectOption("30");
  await page.getByRole("button", { name: "Save privacy settings" }).click();
  await expect(page.getByText("Privacy settings saved")).toBeVisible();

  let state = await (
    await request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)
  ).json();
  expect(state.preferences).toMatchObject({ store_transcripts: false, data_retention_days: 30 });

  await page.reload();
  await expect(
    page.getByRole("switch", { name: "Keep conversation transcripts" }),
  ).not.toBeChecked();

  await page.getByLabel("Current level").selectOption("B2");
  await page.getByRole("button", { name: "Save learning profile" }).click();
  await expect(page.getByText("Learning profile saved")).toBeVisible();
  state = await (await request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)).json();
  expect(state.profile.current_level).toBe("B2");
});

test("deleting learning data and the account requires typed confirmation", async ({
  page,
  request,
}) => {
  const email = uniqueEmail("delete");
  await signUp(page, "Chloé", email);
  await request.post(`${MOCK}/__onboard`, { data: { email } });
  await page.goto("/settings");

  await page.getByRole("button", { name: "Delete learning data" }).click();
  const dataDialog = page.getByRole("dialog", { name: "Delete all your learning data?" });
  const confirmData = dataDialog.getByRole("button", { name: "Delete learning data" });
  await expect(confirmData).toBeDisabled();
  await dataDialog.getByLabel(/Type DELETE to confirm/).fill("DELETE");
  await confirmData.click();
  await expect(page.getByText("Your learning data was deleted")).toBeVisible();

  await page.getByRole("button", { name: "Delete account" }).click();
  const accountDialog = page.getByRole("dialog", { name: "Delete your account?" });
  await accountDialog.getByLabel(/Type DELETE to confirm/).fill("delete");
  await expect(accountDialog.getByRole("button", { name: "Delete my account" })).toBeDisabled();
  await accountDialog.getByLabel(/Type DELETE to confirm/).fill("DELETE");
  await accountDialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/\/\?account=deleted$/);

  const state = await (
    await request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)
  ).json();
  expect(state.exists).toBe(false);

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password don’t match.")).toBeVisible();
});

test("learners in onboarding can sign out", async ({ page }) => {
  await signUp(page, "Dmitri", uniqueEmail("signout"));
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/onboarding");
  await expect(page).toHaveURL(/\/sign-in\?next=/);
});
