import { describe, expect, it } from "vitest";

import {
  examFamilyHint,
  isoDateDaysFromToday,
  learningProfileSchema,
  suggestedTargetLevel,
  toOnboardingRpcArgs,
  weeklyMinutesFor,
} from "./onboarding";

const valid = {
  currentLevel: "A2",
  targetLevel: "B1",
  objective: "delf_exam",
  intensity: "regular",
  mainDifficulty: "grammar",
  conversationStyle: "balanced",
} as const;

describe("learning profile", () => {
  it("accepts a complete profile", () => {
    expect(learningProfileSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a target below the current level", () => {
    const result = learningProfileSchema.safeParse({
      ...valid,
      currentLevel: "B2",
      targetLevel: "A2",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["targetLevel"]);
  });

  it("rejects past exam dates and malformed dates", () => {
    expect(
      learningProfileSchema.safeParse({ ...valid, targetExamDate: "2001-01-01" }).success,
    ).toBe(false);
    expect(learningProfileSchema.safeParse({ ...valid, targetExamDate: "next week" }).success).toBe(
      false,
    );
    expect(
      learningProfileSchema.safeParse({ ...valid, targetExamDate: isoDateDaysFromToday(30) })
        .success,
    ).toBe(true);
  });

  it("rejects unknown enum values", () => {
    expect(learningProfileSchema.safeParse({ ...valid, currentLevel: "D1" }).success).toBe(false);
  });

  it("maps to the database function arguments", () => {
    const profile = learningProfileSchema.parse({ ...valid, intensity: "intensive" });
    expect(toOnboardingRpcArgs(profile)).toEqual({
      p_current_level: "A2",
      p_target_level: "B1",
      p_objective: "delf_exam",
      p_intensity: "intensive",
      p_main_difficulty: "grammar",
      p_conversation_style: "balanced",
      p_weekly_minutes_goal: 300,
    });
  });
});

describe("onboarding helpers", () => {
  it("suggests the next level up", () => {
    expect(suggestedTargetLevel("A1")).toBe("A2");
    expect(suggestedTargetLevel("C2")).toBe("C2");
  });

  it("derives weekly minutes from intensity", () => {
    expect(weeklyMinutesFor("light")).toBe(45);
  });

  it("explains DELF vs DALF mismatches", () => {
    expect(examFamilyHint("delf_exam", "C1")).toMatch(/DALF C1/);
    expect(examFamilyHint("dalf_exam", "B2")).toMatch(/DELF B2/);
    expect(examFamilyHint("delf_exam", "B2")).toBeNull();
    expect(examFamilyHint("travel", "C2")).toBeNull();
  });

  it("computes UTC dates", () => {
    expect(isoDateDaysFromToday(1, new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});
