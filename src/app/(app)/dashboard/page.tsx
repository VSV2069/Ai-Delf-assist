import { MessagesSquare, UserRoundCog } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CEFR_LEVEL_INFO } from "@/domain/cefr";
import { requireUser } from "@/server/auth/session";
import { getProfile } from "@/server/profiles";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const user = await requireUser("/dashboard");
  const profile = await getProfile(user);
  const name = profile?.display_name ?? "there";
  const onboarded = Boolean(profile?.onboarding_completed_at);

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground" lang="fr">
          Bonjour,
        </p>
        <h1 className="font-display text-display-lg">{name}</h1>
      </header>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRoundCog className="size-4 text-brand" aria-hidden="true" />
              Learning profile
            </CardTitle>
            <CardDescription>
              {onboarded
                ? "Your teacher adapts every conversation to this profile."
                : "Not set up yet — your level and goal let Camille adapt to you."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-surface-sunken px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">Current level</dt>
                <dd className="mt-0.5 font-medium">
                  {profile?.current_level ? (
                    <span className="flex items-center gap-2">
                      <Badge variant="brand">{profile.current_level}</Badge>
                      {CEFR_LEVEL_INFO[profile.current_level].name}
                    </span>
                  ) : (
                    "Not set"
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-surface-sunken px-3 py-2.5">
                <dt className="text-xs text-muted-foreground">Target level</dt>
                <dd className="mt-0.5 font-medium">
                  {profile?.target_level ? (
                    <Badge variant="brand">{profile.target_level}</Badge>
                  ) : (
                    "Not set"
                  )}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <EmptyState
          icon={MessagesSquare}
          title="No sessions yet"
          description="Your conversations with Camille, their transcripts and reports will appear here."
          className="py-10"
        />
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading your dashboard">
      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-10 w-56" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
