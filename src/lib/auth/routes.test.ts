import { describe, expect, it } from "vitest";

import { isProtectedPath, resolveAuthRedirect, safeNextPath } from "./routes";

describe("safeNextPath", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/classroom?mode=strict", "/classroom?mode=strict"],
    ["  /settings  ", "/settings"],
  ])("accepts relative path %j", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    "https://evil.example/phish",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "dashboard",
    "",
    "/ok\u0000bad",
    "/back\\slash",
    undefined,
    42,
  ])("rejects %j", (input) => {
    expect(safeNextPath(input)).toBe("/dashboard");
  });

  it("normalises dot segments without escaping the origin", () => {
    expect(safeNextPath("/a/../../settings")).toBe("/settings");
  });
});

describe("resolveAuthRedirect", () => {
  it("sends signed-out visitors of protected pages to sign-in with a return path", () => {
    expect(resolveAuthRedirect("/classroom", "?topic=a1", false)).toBe(
      "/sign-in?next=%2Fclassroom%3Ftopic%3Da1",
    );
  });

  it("lets signed-out visitors browse public pages", () => {
    expect(resolveAuthRedirect("/", "", false)).toBeNull();
    expect(resolveAuthRedirect("/sign-in", "", false)).toBeNull();
    expect(resolveAuthRedirect("/privacy", "", false)).toBeNull();
  });

  it("sends signed-in learners away from guest-only pages", () => {
    expect(resolveAuthRedirect("/sign-in", "", true)).toBe("/dashboard");
    expect(resolveAuthRedirect("/sign-up", "", true)).toBe("/dashboard");
  });

  it("does not treat look-alike paths as protected", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/sessions")).toBe(true);
    expect(isProtectedPath("/dashboards")).toBe(false);
    expect(resolveAuthRedirect("/reset-password", "", false)).toBeNull();
  });
});

describe("isAdminPath", () => {
  it("matches the admin console only", async () => {
    const { isAdminPath } = await import("./routes");
    expect(isAdminPath("/admin")).toBe(true);
    expect(isAdminPath("/admin/users/123")).toBe(true);
    expect(isAdminPath("/administrator")).toBe(false);
  });
});
