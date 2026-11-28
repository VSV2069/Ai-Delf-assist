"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

import { signUpAction } from "./actions";
import { FormMessage } from "./form-message";
import { PasswordRequirements } from "./password-requirements";
import { INITIAL_AUTH_STATE } from "./schemas";

const PLANS = new Set(["free", "pro", "exam"]);

export function SignUpForm() {
  const searchParams = useSearchParams();
  const planParam = searchParams.get("plan");
  const plan = planParam && PLANS.has(planParam) ? planParam : "free";
  const [state, formAction, pending] = useActionState(signUpAction, INITIAL_AUTH_STATE);
  const [password, setPassword] = useState("");
  const timezoneRef = useRef<HTMLInputElement>(null);

  // The browser's time zone keeps streaks aligned with the learner's day.
  useEffect(() => {
    if (timezoneRef.current) {
      timezoneRef.current.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
    }
  }, []);

  if (state.status === "success") {
    return (
      <div className="space-y-5">
        <FormMessage state={state} />
        <p className="text-sm text-muted-foreground">
          Didn’t get it? Check your spam folder, or{" "}
          <Link href="/sign-in" className="font-medium text-brand hover:underline">
            sign in
          </Link>{" "}
          once you’ve confirmed.
        </p>
      </div>
    );
  }

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <input ref={timezoneRef} type="hidden" name="timezone" defaultValue="" />
      <input type="hidden" name="plan" value={plan} />
      <FormField id="sign-up-name" label="Your name" errors={fieldErrors?.displayName}>
        {(control) => (
          <Input
            {...control}
            name="displayName"
            autoComplete="given-name"
            placeholder="Marie"
            defaultValue={values?.displayName}
            required
          />
        )}
      </FormField>
      <FormField id="sign-up-email" label="Email" errors={fieldErrors?.email}>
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
        id="sign-up-password"
        label="Password"
        errors={fieldErrors?.password}
        hint={<PasswordRequirements value={password} />}
      >
        {(control) => (
          <PasswordInput
            {...control}
            name="password"
            autoComplete="new-password"
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        )}
      </FormField>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Create my account
      </Button>
      <p className="text-center text-xs text-pretty text-muted-foreground">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
