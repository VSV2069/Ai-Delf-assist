"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

import { signInAction } from "./actions";
import { authErrorMessage } from "./errors";
import { FormMessage } from "./form-message";
import { type AuthFormState, INITIAL_AUTH_STATE } from "./schemas";

export function SignInForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const linkError = searchParams.get("error");
  const [state, formAction, pending] = useActionState(signInAction, INITIAL_AUTH_STATE);

  const shown: AuthFormState =
    state.status === "idle" && linkError
      ? { status: "error", message: authErrorMessage({ code: linkError }) }
      : state;
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={shown} />
      <input type="hidden" name="next" value={next} />
      <FormField id="sign-in-email" label="Email" errors={fieldErrors?.email}>
        {(control) => (
          <Input
            {...control}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="marie@example.com"
            defaultValue={values?.email}
            required
          />
        )}
      </FormField>
      <FormField
        id="sign-in-password"
        label="Password"
        errors={fieldErrors?.password}
        labelAside={
          <Link
            href="/forgot-password"
            className="rounded-sm text-xs font-medium text-brand hover:underline"
          >
            Forgot password?
          </Link>
        }
      >
        {(control) => (
          <PasswordInput {...control} name="password" autoComplete="current-password" required />
        )}
      </FormField>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Sign in
      </Button>
    </form>
  );
}
