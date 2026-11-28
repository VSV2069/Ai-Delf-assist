import { KeyRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { AuthHeading } from "@/features/auth/auth-heading";
import { AuthFormSkeleton } from "@/features/auth/form-skeleton";
import { NotConfiguredNotice } from "@/features/auth/not-configured-notice";
import { ResetPasswordForm } from "@/features/auth/reset-password-form";
import { getSupabasePublicConfig } from "@/lib/env/public";
import { getSessionUser } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Choose a new password",
};

/** Reached from the recovery email: the callback has created a short-lived session. */
async function ResetPasswordGate() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <div className="space-y-5">
        <Alert variant="warning">
          <KeyRound />
          <AlertTitle>This reset link has expired</AlertTitle>
          <AlertDescription>
            <p>Reset links work once and only for a short time. Request a new one to continue.</p>
          </AlertDescription>
        </Alert>
        <Button asChild className="w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </div>
    );
  }
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  const configured = getSupabasePublicConfig() !== null;

  return (
    <>
      <AuthHeading
        title="Choose a new password"
        description="Use at least 8 characters with a letter and a number."
      />
      {configured ? (
        <Suspense fallback={<AuthFormSkeleton />}>
          <ResetPasswordGate />
        </Suspense>
      ) : (
        <NotConfiguredNotice />
      )}
    </>
  );
}
