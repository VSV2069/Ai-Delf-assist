import { describe, expect, it } from "vitest";

import {
  canTransition,
  computeDurationSeconds,
  createSessionSchema,
  MAX_SESSION_SECONDS,
} from "./sessions";

describe("session lifecycle", () => {
  it("allows only forward transitions", () => {
    expect(canTransition("created", "active")).toBe(true);
    expect(canTransition("active", "completed")).toBe(true);
    expect(canTransition("created", "completed")).toBe(false);
    expect(canTransition("completed", "active")).toBe(false);
    expect(canTransition("abandoned", "completed")).toBe(false);
  });

  it("computes and clamps durations on the server", () => {
    const end = new Date("2026-11-28T10:10:00Z");
    expect(computeDurationSeconds("2026-11-28T10:00:00Z", end)).toBe(600);
    expect(computeDurationSeconds("2026-11-28T10:20:00Z", end)).toBe(0);
    expect(computeDurationSeconds("2026-11-27T10:00:00Z", end)).toBe(MAX_SESSION_SECONDS);
    expect(computeDurationSeconds(null, end)).toBeNull();
  });
});

describe("createSessionSchema", () => {
  it("accepts lessons, free practice and placement", () => {
    expect(
      createSessionSchema.safeParse({
        kind: "lesson",
        materialId: "6f9619ff-8b86-4d11-b42d-00c04fc964ff",
      }).success,
    ).toBe(true);
    expect(createSessionSchema.safeParse({ kind: "practice", topic: "le cinéma" }).success).toBe(
      true,
    );
    expect(createSessionSchema.safeParse({ kind: "placement" }).success).toBe(true);
  });

  it("accepts a focused practice on a known rule only, as a conversation of its own", () => {
    const ok = { kind: "practice", focusRuleKey: "passe_compose.auxiliary_etre" };
    expect(createSessionSchema.safeParse(ok).success).toBe(true);
    expect(createSessionSchema.safeParse({ ...ok, focusRuleKey: "made.up" }).success).toBe(false);
    expect(createSessionSchema.safeParse({ ...ok, kind: "lesson" }).success).toBe(false);
    expect(createSessionSchema.safeParse({ ...ok, topic: "le cinéma" }).success).toBe(false);
  });

  it("rejects exams, unknown modes and ambiguous requests", () => {
    expect(createSessionSchema.safeParse({ kind: "exam" }).success).toBe(false);
    expect(createSessionSchema.safeParse({ kind: "practice", mode: "chaotic" }).success).toBe(
      false,
    );
    expect(
      createSessionSchema.safeParse({
        kind: "lesson",
        materialId: "6f9619ff-8b86-4d11-b42d-00c04fc964ff",
        topic: "x",
      }).success,
    ).toBe(false);
  });
});
