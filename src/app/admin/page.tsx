import {
  Activity,
  BadgeCheck,
  CalendarPlus,
  ClipboardCheck,
  MessagesSquare,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SignupsChart } from "@/features/admin/signups-chart";
import { StatTile } from "@/features/dashboard/stat-tile";
import { getAdminOverview, requireAdmin } from "@/server/admin";

// The admin layout's title template applies to child segments only, not to this page.
export const metadata: Metadata = { title: "Admin overview" };

function percent(part: number, whole: number) {
  return whole === 0 ? "—" : `${Math.round((part / whole) * 100)}%`;
}

async function OverviewContent() {
  await requireAdmin("/admin");
  let overview;
  try {
    overview = await getAdminOverview();
  } catch {
    return <ErrorState description="The overview could not be loaded. Try again in a moment." />;
  }

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile
          icon={Users}
          label="Registered users"
          value={overview.total_users}
          caption={`${overview.signups_7d} in the last 7 days`}
        />
        <StatTile
          icon={BadgeCheck}
          label="Email confirmed"
          value={overview.confirmed_users}
          caption={`${percent(overview.confirmed_users, overview.total_users)} of all accounts`}
        />
        <StatTile
          icon={UserCheck}
          label="Onboarded"
          value={overview.onboarded_users}
          caption={`${percent(overview.onboarded_users, overview.total_users)} finished onboarding`}
        />
        <StatTile
          icon={UserX}
          label="Blocked"
          value={overview.blocked_users}
          caption="Cannot sign in"
        />
        <StatTile
          icon={CalendarPlus}
          label="Sign-ups today"
          value={overview.signups_today}
          caption={`${overview.signups_30d} in 30 days`}
        />
        <StatTile
          icon={Activity}
          label="Active learners"
          value={overview.active_learners_7d}
          caption="With a session in 7 days"
        />
        <StatTile
          icon={MessagesSquare}
          label="Sessions (7 days)"
          value={overview.sessions_7d}
          caption={`${overview.completed_sessions_total} completed in total`}
        />
        <StatTile
          icon={ClipboardCheck}
          label="Exam simulations"
          value={overview.exam_attempts_7d}
          caption="Started in 7 days"
        />
      </dl>

      <Card>
        <CardHeader>
          <CardTitle>Sign-ups per day</CardTitle>
          <CardDescription>Last 14 days (UTC). Hover a bar for the exact count.</CardDescription>
        </CardHeader>
        <CardContent>
          <SignupsChart data={overview.daily_signups} />
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        AI usage and estimated provider cost appear here once the AI classroom ships.{" "}
        <Link href="/admin/users" className="font-medium text-brand hover:underline">
          Browse users
        </Link>
      </p>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div
      className="space-y-8"
      role="status"
      aria-busy="true"
      aria-label="Loading the admin overview"
    >
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-display-lg">Overview</h1>
        <p className="text-sm text-muted-foreground">
          Registrations and activity across the platform.
        </p>
      </header>
      <Suspense fallback={<OverviewSkeleton />}>
        <OverviewContent />
      </Suspense>
    </div>
  );
}
