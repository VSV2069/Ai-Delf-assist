import { describe, expect, it } from "vitest";

import { adminOverviewSchema, adminUsersHref, isBlocked, parseAdminUserQuery } from "./admin";

describe("admin user query", () => {
  it("parses valid params", () => {
    expect(parseAdminUserQuery({ q: "  marie ", filter: "blocked", page: "3" })).toEqual({
      q: "marie",
      filter: "blocked",
      page: 3,
    });
  });

  it("falls back to safe defaults", () => {
    expect(parseAdminUserQuery({ filter: "everyone", page: "-2" })).toEqual({
      q: "",
      filter: "all",
      page: 1,
    });
    expect(parseAdminUserQuery({ page: "abc", q: ["a", "b"] })).toEqual({
      q: "a",
      filter: "all",
      page: 1,
    });
    expect(parseAdminUserQuery({ q: "x".repeat(500) }).q).toHaveLength(100);
  });

  it("builds canonical links", () => {
    expect(adminUsersHref({ q: "", filter: "all", page: 1 })).toBe("/admin/users");
    expect(adminUsersHref({ q: "lucie", filter: "onboarded", page: 2 })).toBe(
      "/admin/users?q=lucie&filter=onboarded&page=2",
    );
  });
});

describe("admin helpers", () => {
  it("detects active blocks only", () => {
    const now = new Date("2026-11-28T12:00:00Z");
    expect(isBlocked(null, now)).toBe(false);
    expect(isBlocked("2026-11-27T12:00:00Z", now)).toBe(false);
    expect(isBlocked("2126-11-28T12:00:00Z", now)).toBe(true);
  });

  it("coerces database counts", () => {
    const parsed = adminOverviewSchema.parse({
      total_users: "3",
      confirmed_users: 2,
      onboarded_users: 1,
      blocked_users: 0,
      signups_today: 1,
      signups_7d: 3,
      signups_30d: 3,
      active_learners_7d: 1,
      sessions_7d: 4,
      completed_sessions_total: 2,
      exam_attempts_7d: 0,
      daily_signups: [{ day: "2026-11-28", count: 1 }],
    });
    expect(parsed.total_users).toBe(3);
  });
});
