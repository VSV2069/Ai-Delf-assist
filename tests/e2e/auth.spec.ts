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
}

test("signed-out visitors are sent to sign-in with a return path", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fdashboard$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("sign-up validates input before contacting the auth service", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByText("Tell us your name.")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters.")).toBeVisible();
  // Typed values survive the failed submit (never the password).
  await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
});

test("new user registration signs the learner in and starts onboarding", async ({ page }) => {
  const email = uniqueEmail("new");
  await signUp(page, "Marie", email);
  await expect(page).toHaveURL(/\/onboarding$/);
  await expect(
    page.getByRole("heading", { name: "What is your French level today?" }),
  ).toBeVisible();

  // The dashboard waits for onboarding.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/onboarding$/);

  // Guest-only pages redirect signed-in learners away.
  await page.goto("/sign-in");
  await expect(page).not.toHaveURL(/\/sign-in/);
});

test("registering an existing email shows a helpful error", async ({ page, context }) => {
  const email = uniqueEmail("dup");
  await signUp(page, "Marie", email);
  await expect(page).toHaveURL(/\/onboarding$/);
  await context.clearCookies();

  await signUp(page, "Marie", email);
  await expect(page.getByText("An account with this email already exists.")).toBeVisible();
});

test("existing user login, wrong password, return path and sign-out", async ({
  page,
  context,
  request,
}) => {
  const email = uniqueEmail("login");
  await signUp(page, "Bruno", email);
  await expect(page).toHaveURL(/\/onboarding$/);
  await request.post(`${MOCK}/__onboard`, { data: { email } });
  await context.clearCookies();

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("WrongPass99");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That email and password don’t match.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "Bruno" })).toBeVisible();

  await page.getByRole("button", { name: /Account menu for Bruno/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in\?next=/);
});

test("password reset request never reveals whether an account exists", async ({
  page,
  request,
}) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody@example.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/If an account exists for nobody@example.test/)).toBeVisible();
  const requests = await (await request.get(`${MOCK}/__reset-requests`)).json();
  expect(requests).toEqual([{ email: "nobody@example.test" }]);
});

test("an expired reset link is handled gracefully", async ({ page }) => {
  await page.goto("/reset-password");
  await expect(page.getByText("This reset link has expired")).toBeVisible();
  await expect(page.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
    "href",
    "/forgot-password",
  );
});

test("open redirects through ?next= are refused", async ({ page, request }) => {
  const email = uniqueEmail("redirect");
  await signUp(page, "Chloé", email);
  await expect(page).toHaveURL(/\/onboarding$/);
  await request.post(`${MOCK}/__onboard`, { data: { email } });
  await page.context().clearCookies();

  await page.goto("/sign-in?next=//evil.example/phish");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:3300\/dashboard$/);
});
