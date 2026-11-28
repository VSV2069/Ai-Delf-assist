import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isBlocked } from "@/domain/admin";
import {
  LEARNING_INTENSITY_INFO,
  LEARNING_OBJECTIVE_LABELS,
  MAIN_DIFFICULTY_LABELS,
  type LearningIntensity,
  type LearningObjective,
  type MainDifficulty,
} from "@/domain/learning";
import { UserActions } from "@/features/admin/user-actions";
import { getServerEnv } from "@/lib/env/server";
import { formatDuration, formatSessionDate } from "@/lib/utils/format";
import { getAdminUser, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "User" };

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

const when = (iso: string | null) =>
  iso ? new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC" : "—";

async function UserDetail({ params }: { params: PageProps<"/admin/users/[id]">["params"] }) {
  const { id } = await params;
  const admin = await requireAdmin(`/admin/users/${id}`);
  const user = await getAdminUser(id);
  if (!user) notFound();

  const { account, profile, goal, privacy, sessions, session_totals: totals } = user;
  const blocked = isBlocked(account.banned_until);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-display text-display-lg">
            {profile?.display_name ?? account.email ?? "User"}
          </h1>
          <p className="text-sm text-muted-foreground">{account.email}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {account.is_admin ? <Badge variant="brand">Admin</Badge> : null}
          {blocked ? <Badge variant="destructive">Blocked</Badge> : null}
          {account.email_confirmed_at ? (
            <Badge variant="success">Email confirmed</Badge>
          ) : (
            <Badge variant="warning">Unconfirmed</Badge>
          )}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Row label="Signed up" value={when(account.created_at)} />
              <Row label="Last sign-in" value={when(account.last_sign_in_at)} />
              <Row label="Email confirmed" value={when(account.email_confirmed_at)} />
              <Row label="Plan at sign-up" value={account.signup_plan ?? "free"} />
              <Row label="Time zone" value={profile?.timezone ?? "—"} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning profile</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y">
              <Row
                label="Onboarding"
                value={
                  profile?.onboarding_completed_at
                    ? when(profile.onboarding_completed_at)
                    : "Not completed"
                }
              />
              <Row
                label="Level"
                value={
                  profile?.current_level
                    ? `${profile.current_level} → ${profile.target_level ?? "?"}`
                    : "—"
                }
              />
              <Row
                label="Goal"
                value={
                  goal
                    ? (LEARNING_OBJECTIVE_LABELS[goal.objective as LearningObjective] ??
                      goal.objective)
                    : "—"
                }
              />
              <Row
                label="Rhythm"
                value={
                  goal
                    ? (LEARNING_INTENSITY_INFO[goal.intensity as LearningIntensity]?.label ??
                      goal.intensity)
                    : "—"
                }
              />
              <Row
                label="Hardest"
                value={
                  goal
                    ? (MAIN_DIFFICULTY_LABELS[goal.main_difficulty as MainDifficulty] ??
                      goal.main_difficulty)
                    : "—"
                }
              />
              <Row label="Exam date" value={goal?.target_exam_date ?? "—"} />
            </dl>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>
            {totals.total} sessions · {totals.completed} completed ·{" "}
            {formatDuration(totals.total_seconds)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No sessions yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {sessions.map((session) => (
                <li key={session.id} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="min-w-0 truncate" lang="fr">
                    {session.title ?? session.kind}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatSessionDate(session.created_at)} · {session.level} · {session.status}
                    {session.duration_seconds
                      ? ` · ${formatDuration(session.duration_seconds)}`
                      : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Lock className="size-3.5" aria-hidden="true" />
            Transcripts, reports and detected mistakes are private to the learner and not visible to
            admins.
            {privacy
              ? ` Transcript storage is ${privacy.store_transcripts ? "on" : "off"} for this learner.`
              : ""}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>
            Every action, including opening this page, is recorded in the audit log.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserActions
            userId={account.id}
            email={account.email}
            blocked={blocked}
            isSelf={account.id === admin.id}
            writeActionsAvailable={Boolean(getServerEnv().SUPABASE_SECRET_KEY)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/users"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> All users
      </Link>
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
        <UserDetail params={params} />
      </Suspense>
    </div>
  );
}
