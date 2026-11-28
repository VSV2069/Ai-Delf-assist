"use client";

import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";

import { updatePasswordAction } from "./actions";
import { FormMessage } from "./form-message";
import { PasswordRequirements } from "./password-requirements";
import { INITIAL_AUTH_STATE } from "./schemas";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePasswordAction, INITIAL_AUTH_STATE);
  const [password, setPassword] = useState("");
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <FormMessage state={state} />
      <FormField
        id="reset-password"
        label="New password"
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
      <FormField
        id="reset-confirm"
        label="Confirm new password"
        errors={fieldErrors?.confirmPassword}
      >
        {(control) => (
          <PasswordInput {...control} name="confirmPassword" autoComplete="new-password" required />
        )}
      </FormField>
      <Button type="submit" size="lg" className="w-full" loading={pending}>
        Update password
      </Button>
    </form>
  );
}
