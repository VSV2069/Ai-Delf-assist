/**
 * Route rules shared by the proxy (optimistic redirects) and auth flows.
 * Pure functions — unit-tested in routes.test.ts.
 */

export const DEFAULT_AFTER_SIGN_IN = "/dashboard";
export const SIGN_IN_PATH = "/sign-in";

/** Areas that require a signed-in learner. */
export const PROTECTED_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/classroom",
  "/exam",
  "/exams",
  "/learn",
  "/mistakes",
  "/progress",
  "/reports",
  "/settings",
  "/admin",
] as const;

/** Pages that make no sense once signed in. */
export const GUEST_ONLY_PATHS = ["/sign-in", "/sign-up", "/forgot-password"] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isAdminPath(pathname: string): boolean {
  return matchesPrefix(pathname, "/admin");
}

export function isGuestOnlyPath(pathname: string): boolean {
  return (GUEST_ONLY_PATHS as readonly string[]).includes(pathname);
}

/**
 * Accepts only same-origin relative paths ("/dashboard?x=1"). Rejects
 * absolute URLs, protocol-relative URLs ("//evil.com"), backslash tricks and
 * control characters, so `?next=` can never become an open redirect.
 */
export function safeNextPath(next: unknown, fallback: string = DEFAULT_AFTER_SIGN_IN): string {
  if (typeof next !== "string") return fallback;
  const value = next.trim();
  if (value.length === 0 || value.length > 512) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\\]/.test(value)) return fallback;
  try {
    const url = new URL(value, "http://internal.invalid");
    if (url.origin !== "http://internal.invalid") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Decides an optimistic redirect for the proxy. Returns the target path or
 * null to continue. Authoritative checks still happen in the DAL.
 */
export function resolveAuthRedirect(
  pathname: string,
  search: string,
  isAuthenticated: boolean,
): string | null {
  if (!isAuthenticated && isProtectedPath(pathname)) {
    const next = safeNextPath(`${pathname}${search}`);
    return `${SIGN_IN_PATH}?next=${encodeURIComponent(next)}`;
  }
  if (isAuthenticated && isGuestOnlyPath(pathname)) {
    return DEFAULT_AFTER_SIGN_IN;
  }
  return null;
}
