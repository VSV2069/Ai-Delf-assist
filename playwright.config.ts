import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3300;
const MOCK_SUPABASE_PORT = 54399;

/**
 * End-to-end tests run the real app (next dev) against an in-memory Supabase
 * Auth/PostgREST stand-in (tests/e2e/mock-supabase.mjs), so auth flows,
 * cookies and the proxy are exercised without a hosted project.
 * Live-provider journeys are covered separately once credentials exist.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  timeout: 60_000,
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: "off",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "npx tsx tests/e2e/mock-supabase.mjs",
      url: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/health`,
      reuseExistingServer: false,
      env: { MOCK_SUPABASE_PORT: String(MOCK_SUPABASE_PORT) },
    },
    {
      command: `node scripts/vendor-mediapipe.mjs && npx next dev --port ${APP_PORT} --hostname 127.0.0.1`,
      url: `http://127.0.0.1:${APP_PORT}/`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${APP_PORT}`,
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK_SUPABASE_PORT}`,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e_mock",
        // Test-only value understood by the mock (enables account deletion).
        SUPABASE_SECRET_KEY: "sb_secret_e2e_mock",
        // Test-only OpenAI stand-in (tests/e2e/mock-supabase.mjs): client secrets are
        // minted locally; no request ever reaches api.openai.com.
        OPENAI_API_KEY: "sk-e2e-mock",
        OPENAI_BASE_URL: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/openai/v1`,
        NEXT_TELEMETRY_DISABLED: "1",
        PLAYWRIGHT: "1",
      },
    },
  ],
});
