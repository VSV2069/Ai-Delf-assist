import { CircleAlert, MailCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";

import type { AuthFormState } from "./schemas";

/** Form-level feedback announced to assistive technology. */
export function FormMessage({ state }: { state: AuthFormState }) {
  if (state.status === "success") {
    return (
      <Alert variant="success" aria-live="polite">
        <MailCheck />
        <AlertDescription className="text-foreground">{state.message}</AlertDescription>
      </Alert>
    );
  }
  if (state.status === "error" && state.message) {
    return (
      <Alert variant="destructive" aria-live="assertive">
        <CircleAlert />
        <AlertDescription className="text-foreground">{state.message}</AlertDescription>
      </Alert>
    );
  }
  return null;
}
