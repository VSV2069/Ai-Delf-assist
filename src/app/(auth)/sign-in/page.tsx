import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthHeading } from "@/features/auth/auth-heading";
import { AuthFormSkeleton } from "@/features/auth/form-skeleton";
import { NotConfiguredNotice } from "@/features/auth/not-configured-notice";
import { SignInForm } from "@/features/auth/sign-in-form";
import { getSupabasePublicConfig } from "@/lib/env/public";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function SignInPage() {
  const configured = getSupabasePublicConfig() !== null;

  return (
    <>
      <AuthHeading title="Welcome back" description="Sign in to continue your French practice." />
      {configured ? (
        <Suspense fallback={<AuthFormSkeleton />}>
          <SignInForm />
        </Suspense>
      ) : (
        <NotConfiguredNotice />
      )}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        New to DELF AI Examiner?{" "}
        <Link href="/sign-up" className="font-medium text-brand hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
