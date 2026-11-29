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

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("the admin console is invisible to visitors and learners", async ({ page }) => {
  const anonymous = await page.goto("/admin");
  expect(anonymous?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page doesn’t exist." })).toBeVisible();

  await signUp(page, "Lucie", uniqueEmail("learner"));
  const learner = await page.goto("/admin/users");
  expect(learner?.status()).toBe(404);
  await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(0);
});

test("an admin manages registrations end to end", async ({ page, context, browser, request }) => {
  const learnerEmail = uniqueEmail("learner");
  await signUp(page, "Lucie", learnerEmail);
  await context.clearCookies();

  const ownerEmail = uniqueEmail("owner");
  await signUp(page, "Owner", ownerEmail);
  await request.post(`${MOCK}/__onboard`, { data: { email: ownerEmail } });
  await request.post(`${MOCK}/__make-admin`, { data: { email: ownerEmail } });
  await context.clearCookies();
  await signIn(page, ownerEmail);
  await expect(page).toHaveURL(/\/dashboard$/);

  // Overview, reached from the account menu.
  await page
    .getByRole("button", { name: /Account menu for Owner/ })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Admin console" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("Registered users")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign-ups per day" })).toBeVisible();

  // Users list + search.
  await page.goto("/admin/users");
  await expect(page.getByText(learnerEmail)).toBeVisible();
  await expect(page.getByText(ownerEmail)).toBeVisible();
  await page.getByLabel("Search").fill("learner-");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/q=learner-/);
  await expect(page.getByText(ownerEmail)).toHaveCount(0);

  // Detail: metadata only.
  await page.getByRole("link", { name: "Lucie" }).click();
  await expect(page.getByRole("heading", { name: "Lucie" })).toBeVisible();
  await expect(page.getByText(/not visible to\s+admins/)).toBeVisible();

  // Block → the learner cannot sign in.
  await page.getByRole("button", { name: "Block account" }).click();
  await expect(page.getByText("Account blocked")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unblock account" })).toBeVisible();

  const learnerContext = await browser.newContext();
  const learnerPage = await learnerContext.newPage();
  await signIn(learnerPage, learnerEmail);
  await expect(learnerPage.getByText("This account has been suspended.")).toBeVisible();
  await learnerContext.close();

  await page.getByRole("button", { name: "Unblock account" }).click();
  await expect(page.getByText("Account unblocked")).toBeVisible();

  // Delete with typed confirmation.
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Type DELETE to confirm/).fill("DELETE");
  await dialog.getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/admin\/users$/);
  // Previously visited routes stay mounted (hidden) by React <Activity>; assert visibility.
  // Several hidden copies can exist (e.g. the earlier filtered list), so count visible ones.
  await expect(
    page.getByRole("main").getByText(learnerEmail).filter({ visible: true }),
  ).toHaveCount(0);
  await expect(page.getByText("1–1 of 1")).toBeVisible();

  // Audit trail.
  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Audit log" })
    .click();
  for (const label of ["Deleted user", "Unblocked user", "Blocked user", "Viewed user"]) {
    await expect(page.getByText(label).first()).toBeVisible();
  }

  // Content publishing.
  await page.goto("/admin/content");
  const toggle = page.getByRole("switch", { name: "Published: Raconter son week-end" });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(page.getByText("Unpublished", { exact: true })).toBeVisible();
  await expect(toggle).not.toBeChecked();
});

test("admins cannot block or delete themselves", async ({ page, context, request }) => {
  const ownerEmail = uniqueEmail("self");
  await signUp(page, "Owner", ownerEmail);
  await request.post(`${MOCK}/__onboard`, { data: { email: ownerEmail } });
  await request.post(`${MOCK}/__make-admin`, { data: { email: ownerEmail } });
  await context.clearCookies();
  await signIn(page, ownerEmail);
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/admin/users");
  await page.getByRole("link", { name: "Owner" }).click();
  await expect(page.getByText("This is your own account. Manage it from Settings.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Block account" })).toHaveCount(0);
});
