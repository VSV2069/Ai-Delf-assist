import { describe, expect, it } from "vitest";

import { authErrorMessage, GENERIC_AUTH_ERROR } from "./errors";
import {
  fieldErrorsOf,
  formDataToObject,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "./schemas";

describe("auth schemas", () => {
  it("normalises email addresses", () => {
    const result = signInSchema.parse({ email: "  Marie@Example.COM ", password: "x" });
    expect(result.email).toBe("marie@example.com");
  });

  it.each([
    ["short1", "Use at least 8 characters."],
    ["12345678", "Include at least one letter."],
    ["abcdefgh", "Include at least one number."],
  ])("rejects weak password %j", (password, message) => {
    const result = signUpSchema.safeParse({
      displayName: "Marie",
      email: "m@example.com",
      password,
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrorsOf(result.error).password).toContain(message);
  });

  it("accepts a valid sign-up", () => {
    const result = signUpSchema.safeParse({
      displayName: "  Marie  ",
      email: "m@example.com",
      password: "Bonjour2026",
      timezone: "Europe/Paris",
    });
    expect(result.success && result.data.displayName).toBe("Marie");
  });

  it("requires matching passwords on reset", () => {
    const result = resetPasswordSchema.safeParse({
      password: "Bonjour2026",
      confirmPassword: "Bonjour2027",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(fieldErrorsOf(result.error).confirmPassword).toEqual(["The passwords don’t match."]);
    }
  });

  it("converts FormData, ignoring empty values", () => {
    const formData = new FormData();
    formData.set("email", "m@example.com");
    formData.set("next", "");
    expect(formDataToObject(formData)).toEqual({ email: "m@example.com" });
  });
});

describe("authErrorMessage", () => {
  it("maps known Supabase codes to safe messages", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toMatch(/don’t match/);
    expect(authErrorMessage({ code: "over_email_send_rate_limit" })).toMatch(/wait a few minutes/);
    expect(authErrorMessage({ code: "email_address_not_authorized" })).toMatch(
      /can’t send a confirmation email/,
    );
  });

  it("never echoes unknown provider messages", () => {
    expect(authErrorMessage({ code: "something_new", message: "internal detail" })).toBe(
      GENERIC_AUTH_ERROR,
    );
    expect(authErrorMessage(new Error("db exploded"))).toBe(GENERIC_AUTH_ERROR);
    expect(authErrorMessage({ code: "__proto__" })).toBe(GENERIC_AUTH_ERROR);
  });
});
