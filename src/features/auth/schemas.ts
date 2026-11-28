import { z } from "zod";

/**
 * Auth form validation. Password rules mirror supabase/config.jsonc
 * (minimum 8 characters, letters and digits) so the server never rejects
 * what the form accepted. 72 is bcrypt's input limit.
 */
export const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address."));

export const newPasswordSchema = z
  .string({ error: "Choose a password." })
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export const signUpSchema = z.object({
  displayName: z
    .string({ error: "Tell us your name." })
    .trim()
    .min(1, "Tell us your name.")
    .max(80, "Use at most 80 characters."),
  email: emailSchema,
  password: newPasswordSchema,
  timezone: z.string().max(64).optional(),
  plan: z.enum(["free", "pro", "exam"]).optional(),
});

export const signInSchema = z.object({
  email: emailSchema,
  // Don't reveal password rules at sign-in.
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password.").max(72),
  next: z.string().max(512).optional(),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string({ error: "Confirm your new password." }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don’t match.",
  });

export type FieldErrors = Partial<Record<string, string[]>>;

export type AuthFormState =
  | { status: "idle" }
  | {
      status: "error";
      message?: string;
      fieldErrors?: FieldErrors;
      /** Non-secret values to restore after a failed submit (never passwords). */
      values?: Record<string, string>;
    }
  | { status: "success"; message: string };

export const INITIAL_AUTH_STATE: AuthFormState = { status: "idle" };

/** FormData → plain object of string fields (files are ignored). */
export function formDataToObject(formData: FormData): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && value !== "") result[key] = value;
  }
  return result;
}

export function fieldErrorsOf(error: z.ZodError): FieldErrors {
  return z.flattenError(error).fieldErrors as FieldErrors;
}
