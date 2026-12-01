import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3300;
const MOCK_SUPABASE_PORT = 54399;

/** E2E_PRODUCTION=1 runs the suite against `next build && next start` (production CSP). */
const PRODUCTION = process.env.E2E_PRODUCTION === "1";
/**
 * E2E_AI_PROVIDER=gemini runs the app with Gemini as the AI provider against
 * the local Gemini stand-in (token mints, structured outputs, TTS); specs play
 * the Live WebSocket with `page.routeWebSocket`. Nothing reaches Google.
 */
const GEMINI = process.env.E2E_AI_PROVIDER === "gemini";
/** E2E_ALL_BROWSERS=1 adds Firefox and WebKit (installed by `npx playwright install`, e.g. in CI). */
const ALL_BROWSERS = process.env.E2E_ALL_BROWSERS === "1";
/**
 * Specs that need no Chromium-only switches (fake media devices, WebGL,
 * the WebRTC loopback peer) and therefore run in every engine.
 */
const PORTABLE_SPECS =
  /(auth|onboarding-settings|exams|progress|admin|security|data-isolation)\.spec\.ts$/;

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
    ...(ALL_BROWSERS
      ? [
          {
            name: "desktop-firefox",
            use: { ...devices["Desktop Firefox"] },
            testMatch: PORTABLE_SPECS,
          },
          {
            name: "desktop-webkit",
            use: { ...devices["Desktop Safari"] },
            testMatch: PORTABLE_SPECS,
          },
          { name: "mobile-webkit", use: { ...devices["iPhone 14"] }, testMatch: PORTABLE_SPECS },
        ]
      : []),
  ],
  webServer: [
    {
      command: "npx tsx tests/e2e/mock-supabase.mjs",
      url: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/health`,
      reuseExistingServer: false,
      env: { MOCK_SUPABASE_PORT: String(MOCK_SUPABASE_PORT) },
    },
    {
      command: PRODUCTION
        ? `node scripts/vendor-mediapipe.mjs && npx next build && npx next start --port ${APP_PORT} --hostname 127.0.0.1`
        : `node scripts/vendor-mediapipe.mjs && npx next dev --port ${APP_PORT} --hostname 127.0.0.1`,
      url: `http://127.0.0.1:${APP_PORT}/`,
      reuseExistingServer: false,
      timeout: PRODUCTION ? 600_000 : 180_000,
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
        ...(GEMINI
          ? {
              AI_PROVIDER: "gemini",
              GEMINI_API_KEY: "gemini-e2e-mock",
              GEMINI_BASE_URL: `http://127.0.0.1:${MOCK_SUPABASE_PORT}/gemini`,
            }
          : {}),
        NEXT_TELEMETRY_DISABLED: "1",
        PLAYWRIGHT: "1",
      },
    },
  ],
});
