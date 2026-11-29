import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Logo } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";
import { requireUser } from "@/server/auth/session";
import { getProfile } from "@/server/profiles";

export const metadata: Metadata = {
  title: "Set up your learning profile",
};

async function OnboardingGate() {
  const user = await requireUser("/onboarding");
  const profile = await getProfile(user);
  if (profile?.onboarding_completed_at) redirect("/dashboard");
  const firstName = profile?.display_name?.split(/\s+/)[0] ?? "";
  return <OnboardingWizard firstName={firstName} />;
}

function WizardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-2 w-full" />
      <Skeleton className="h-9 w-3/4" />
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-20 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-surface-sunken/60">
      <header className="container-page flex h-16 items-center justify-between">
        <Link href="/" className="rounded-md">
          <Logo />
        </Link>
        <SignOutButton />
      </header>
      <main id="main" className="container-page flex-1 pt-6 pb-16 sm:pt-10">
        <div className="mx-auto max-w-3xl">
          <Suspense fallback={<WizardSkeleton />}>
            <OnboardingGate />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
