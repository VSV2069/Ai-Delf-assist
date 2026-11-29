import { expect, test as base } from "@playwright/test";

export * from "@playwright/test";

/**
 * Every E2E test runs under the app's real Content-Security-Policy (set in
 * next.config.ts) and fails if the browser reports a violation — from the
 * page (securitypolicyviolation, across navigations) or from a worker (the
 * browser's own "Content Security Policy" console errors). A test that
 * provokes a violation on purpose says so with EXPECTED_CSP_VIOLATION.
 */
export const EXPECTED_CSP_VIOLATION = { type: "expected-csp-violation" } as const;

export const test = base.extend<{ cspGuard: void }>({
  cspGuard: [
    async ({ page }, use, testInfo) => {
      const violations: string[] = [];
      await page.exposeBinding("__reportCspViolation", (_source, report: string) => {
        violations.push(report);
      });
      await page.addInitScript(() => {
        document.addEventListener("securitypolicyviolation", (event) => {
          const report = (window as unknown as { __reportCspViolation?: (r: string) => void })
            .__reportCspViolation;
          report?.(`${event.effectiveDirective} blocked ${event.blockedURI || "inline"}`);
        });
      });
      page.on("console", (message) => {
        if (message.type() === "error" && /Content.Security.Policy/i.test(message.text())) {
          violations.push(message.text());
        }
      });
      await use();
      if (testInfo.annotations.some((note) => note.type === EXPECTED_CSP_VIOLATION.type)) return;
      expect(violations, "Content-Security-Policy violations").toEqual([]);
    },
    { auto: true },
  ],
});
