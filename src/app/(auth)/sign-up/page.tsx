import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthHeading } from "@/features/auth/auth-heading";
import { AuthFormSkeleton } from "@/features/auth/form-skeleton";
import { NotConfiguredNotice } from "@/features/auth/not-configured-notice";
import { SignUpForm } from "@/features/auth/sign-up-form";
import { getSupabasePublicConfig } from "@/lib/env/public";

export const metadata: Metadata = {
  title: "Create your account",
};

export default function SignUpPage() {
  const configured = getSupabasePublicConfig() !== null;

  return (
    <>
      <AuthHeading
        title="Create your account"
        description="Free during early access. Your first conversation is five minutes away."
      />
      {configured ? (
        <Suspense fallback={<AuthFormSkeleton fields={3} />}>
          <SignUpForm />
        </Suspense>
      ) : (
        <NotConfiguredNotice />
      )}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </>
  );
}
