import type { Metadata } from "next";
import Link from "next/link";

import { AuthHeading } from "@/features/auth/auth-heading";
import { ForgotPasswordForm } from "@/features/auth/forgot-password-form";
import { NotConfiguredNotice } from "@/features/auth/not-configured-notice";
import { getSupabasePublicConfig } from "@/lib/env/public";

export const metadata: Metadata = {
  title: "Reset your password",
};

export default function ForgotPasswordPage() {
  const configured = getSupabasePublicConfig() !== null;

  return (
    <>
      <AuthHeading
        title="Forgot your password?"
        description="Enter the email you signed up with and we’ll send you a link to choose a new one."
      />
      {configured ? <ForgotPasswordForm /> : <NotConfiguredNotice />}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-medium text-brand hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
