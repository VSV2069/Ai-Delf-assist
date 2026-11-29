import { expect, test, type Page } from "./helpers/fixtures";

import { MOCK, signUpOnboarded } from "./helpers/realtime-provider";

/**
 * Day 20 performance budgets, measured on the production build only
 * (`npm run test:e2e:prod`) in the phone project: Slow 4G-like network
 * (150 ms RTT, 1.6 Mbps down) and 4× CPU slowdown via the Chrome DevTools
 * Protocol, cold cache. Local numbers are a lab measurement, not field data.
 */
const PRODUCTION = process.env.E2E_PRODUCTION === "1";

/** "Good" Largest Contentful Paint (Core Web Vitals) under the throttling above. */
const LCP_BUDGET_MS = 2500;
/** Compressed JavaScript transferred for a cold load of one screen. */
const JS_BUDGET_KB = 320;

interface Measurement {
  path: string;
  lcpMs: number;
  jsKb: number;
  scripts: number;
}

async function measure(page: Page, path: string): Promise<Measurement> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.clearBrowserCache");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  try {
    await page.goto(path, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    // LCP entries are only exposed to a buffered PerformanceObserver (not getEntriesByType).
    const lcpMs = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          new PerformanceObserver((list) => {
            resolve(Math.round(list.getEntries().at(-1)?.startTime ?? -1));
          }).observe({ type: "largest-contentful-paint", buffered: true });
          setTimeout(() => resolve(-1), 3000);
        }),
    );
    const scripts = await page.evaluate(() => {
      const entries = performance
        .getEntriesByType("resource")
        .filter(
          (entry): entry is PerformanceResourceTiming => entry instanceof PerformanceResourceTiming,
        )
        .filter((entry) => entry.initiatorType === "script" || /\.js(\?|$)/.test(entry.name));
      return {
        count: entries.length,
        bytes: entries.reduce((sum, entry) => sum + entry.encodedBodySize, 0),
      };
    });
    return { path, lcpMs, jsKb: Math.round(scripts.bytes / 1024), scripts: scripts.count };
  } finally {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await cdp.detach();
  }
}

test.beforeEach(async ({ request }) => {
  await request.post(`${MOCK}/__reset`);
});

test("key screens stay within the LCP and JavaScript budgets", async ({ page }, testInfo) => {
  test.skip(!PRODUCTION, "Measured on the production build: npm run test:e2e:prod");
  test.skip(testInfo.project.name !== "mobile-chromium", "Measured once, on the phone profile");
  test.setTimeout(180_000);

  const results: Measurement[] = [];
  for (const path of ["/", "/sign-in"]) results.push(await measure(page, path));

  await signUpOnboarded(page, "Perf");
  for (const path of ["/dashboard", "/learn", "/exams"]) results.push(await measure(page, path));
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page).toHaveURL(/\/classroom\//);
  results.push(await measure(page, new URL(page.url()).pathname));

  await testInfo.attach("performance.json", {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  console.table(results);
  for (const result of results) {
    expect(result.lcpMs, `${result.path} LCP`).toBeGreaterThan(0);
    expect(result.lcpMs, `${result.path} LCP`).toBeLessThanOrEqual(LCP_BUDGET_MS);
    expect(result.jsKb, `${result.path} JavaScript`).toBeLessThanOrEqual(JS_BUDGET_KB);
  }
});
