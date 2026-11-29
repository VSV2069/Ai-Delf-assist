import {
  BookOpenCheck,
  ClipboardCheck,
  Gauge,
  MessagesSquare,
  Repeat2,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import {
  FEEDBACK_DIMENSIONS,
  type Band,
  type FeedbackDimension,
} from "@/ai/evaluation/learning-feedback";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TEACHER_MODE_INFO } from "@/domain/learning";
import type { Recommendation, Weakness } from "@/domain/recommendations";
import { ruleDisplayLabel } from "@/domain/weaknesses";
import { formatDuration, formatSessionDate, frenchTypography } from "@/lib/utils/format";
import { StartSessionButton } from "@/features/classroom/start-session-button";
import type { DashboardData, RecentSession } from "@/server/dashboard";

export function WeeklyGoalCard({
  weekSeconds,
  goalMinutes,
}: {
  weekSeconds: number;
  goalMinutes: number;
}) {
  const minutes = Math.round(weekSeconds / 60);
  const percent = goalMinutes > 0 ? Math.min(100, (minutes / goalMinutes) * 100) : 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="size-4 text-brand" aria-hidden="true" /> This week
        </CardTitle>
        <CardDescription>
          {minutes >= goalMinutes
            ? "Weekly goal reached — bravo !"
            : `${goalMinutes - minutes} minutes to go to reach your weekly goal.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline justify-between text-sm">
          <span className="tabular text-2xl font-semibold tracking-tight">{minutes} min</span>
          <span className="tabular text-muted-foreground">of {goalMinutes} min</span>
        </div>
        <Progress value={percent} aria-label="Weekly practice goal" />
      </CardContent>
    </Card>
  );
}

export function RecommendationCard({
  recommendation,
  classroomAvailable,
}: {
  recommendation: Recommendation | null;
  classroomAvailable: boolean;
}) {
  if (!recommendation) {
    return (
      <EmptyState
        icon={Sparkles}
        title="You’ve done everything we have"
        description="New topics and lessons are added regularly."
      />
    );
  }
  const { item, reason } = recommendation;
  return (
    <Card className="border-brand/30 bg-brand-soft/30">
      <CardHeader>
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">Recommended next</p>
        <CardTitle className="font-display text-2xl font-medium" lang="fr">
          {frenchTypography(item.title)}
        </CardTitle>
        <CardDescription>{item.summary}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Badge variant="brand">{item.level}</Badge>
          <Badge variant="outline">
            {item.kind === "speaking_topic" ? "Speaking topic" : "Grammar lesson"}
          </Badge>
          {item.estimatedMinutes ? (
            <Badge variant="outline">{item.estimatedMinutes} min</Badge>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">{reason}</p>
        <StartSessionButton
          input={{ kind: "lesson", materialId: item.id }}
          label="Start lesson"
          available={classroomAvailable}
          className="w-full sm:w-auto"
        />
      </CardContent>
    </Card>
  );
}

/** Free practice is live; areas that haven't shipped are labelled as upcoming. */
export function QuickActions({ classroomAvailable }: { classroomAvailable: boolean }) {
  return (
    <section aria-labelledby="quick-actions-title" className="space-y-3">
      <h2 id="quick-actions-title" className="text-sm font-semibold">
        Quick actions
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li className="flex items-start gap-3 rounded-2xl border bg-card p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
            <MessagesSquare className="size-4 text-brand" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-2">
            <span className="block space-y-1">
              <span className="block text-sm font-medium">Practice speaking</span>
              <span className="block text-xs text-muted-foreground">
                Free conversation with your AI teacher, at your level.
              </span>
            </span>
            <StartSessionButton
              input={{ kind: "practice" }}
              label="Start"
              available={classroomAvailable}
              variant="outline"
            />
          </span>
        </li>
        <li className="flex items-start gap-3 rounded-2xl border bg-card p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
            <ClipboardCheck className="size-4 text-brand" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-2">
            <span className="block space-y-1">
              <span className="block text-sm font-medium">Exam Center</span>
              <span className="block text-xs text-muted-foreground">
                DELF/DALF speaking tests: format, timings and scoring.
              </span>
            </span>
            <Link href="/exams" className="text-sm font-medium text-brand hover:underline">
              Open the Exam Center
            </Link>
          </span>
        </li>
        <li className="flex items-start gap-3 rounded-2xl border bg-card p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft">
            <Repeat2 className="size-4 text-brand" aria-hidden="true" />
          </span>
          <span className="min-w-0 space-y-2">
            <span className="block space-y-1">
              <span className="block text-sm font-medium">Review mistakes</span>
              <span className="block text-xs text-muted-foreground">
                What keeps coming back, and targeted practice for it.
              </span>
            </span>
            <Link href="/mistakes" className="text-sm font-medium text-brand hover:underline">
              Review your mistakes
            </Link>
          </span>
        </li>
      </ul>
    </section>
  );
}

const STATUS_LABEL: Record<
  RecentSession["status"],
  { label: string; variant: "success" | "warning" | "secondary" | "destructive" }
> = {
  completed: { label: "Completed", variant: "success" },
  active: { label: "In progress", variant: "warning" },
  created: { label: "Not started", variant: "secondary" },
  abandoned: { label: "Ended early", variant: "secondary" },
  failed: { label: "Connection failed", variant: "destructive" },
};

export function RecentSessions({ sessions }: { sessions: RecentSession[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpenCheck className="size-4 text-brand" aria-hidden="true" /> Recent sessions
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <EmptyState
            icon={MessagesSquare}
            title="No sessions yet"
            description="Your conversations with Camille, their transcripts and reports will appear here."
            className="py-8"
          />
        ) : (
          <ul className="divide-y">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium" lang="fr">
                    {session.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatSessionDate(session.startedAt)} · {session.level} ·{" "}
                    {TEACHER_MODE_INFO[session.mode].label}
                    {session.durationSeconds ? ` · ${formatDuration(session.durationSeconds)}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={STATUS_LABEL[session.status].variant}>
                    {STATUS_LABEL[session.status].label}
                  </Badge>
                  {session.status === "completed" ? (
                    <Link
                      href={`/reports/${session.id}`}
                      aria-label={`Report for ${session.title}`}
                      className="text-xs font-medium text-brand hover:underline"
                    >
                      Report
                    </Link>
                  ) : null}
                  {session.status === "active" || session.status === "created" ? (
                    <Link
                      href={`/classroom/${session.id}`}
                      aria-label={`Resume ${session.title}`}
                      className="text-xs font-medium text-brand hover:underline"
                    >
                      Resume
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function WeaknessesCard({ weaknesses }: { weaknesses: Weakness[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="size-4 text-brand" aria-hidden="true" /> To improve
        </CardTitle>
        <CardDescription>Recurring mistakes from the last 30 days.</CardDescription>
      </CardHeader>
      <CardContent>
        {weaknesses.length === 0 ? (
          <p className="rounded-xl bg-surface-sunken px-4 py-6 text-center text-sm text-muted-foreground">
            No recurring mistakes yet. They appear here after your conversations.
          </p>
        ) : (
          <ul className="space-y-3">
            {weaknesses.map((weakness) => (
              <li
                key={weakness.ruleKey}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span>{ruleDisplayLabel(weakness.ruleKey)}</span>
                <Badge variant="warning">{weakness.count}×</Badge>
              </li>
            ))}
          </ul>
        )}
        {weaknesses.length > 0 ? (
          <Link
            href="/mistakes"
            className="mt-4 inline-block text-sm font-medium text-brand hover:underline"
          >
            Review all mistakes
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}

const PERFORMANCE_LABELS: Record<FeedbackDimension, string> = {
  fluency: "Fluency",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  coherence: "Coherence",
  interaction: "Interaction",
};

const PERFORMANCE_BANDS: Record<
  Band,
  { label: string; variant: "success" | "brand" | "warning" | "outline" }
> = {
  above_level: { label: "Above your level", variant: "success" },
  at_level: { label: "At your level", variant: "brand" },
  below_level: { label: "Keep working on it", variant: "warning" },
  insufficient_evidence: { label: "Not enough to judge", variant: "outline" },
};

export function PerformanceCard({ latest }: { latest: DashboardData["latestSkills"] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="size-4 text-brand" aria-hidden="true" /> Performance
        </CardTitle>
        <CardDescription>
          {latest
            ? `From your latest lesson report (${formatSessionDate(latest.date)}).`
            : "Fluency, grammar, vocabulary, coherence and interaction."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {latest ? (
          <>
            <ul className="space-y-2.5">
              {FEEDBACK_DIMENSIONS.map((key) => {
                const band = PERFORMANCE_BANDS[latest.bands[key]];
                return (
                  <li key={key} className="flex items-center justify-between gap-3 text-sm">
                    <span>{PERFORMANCE_LABELS[key]}</span>
                    <Badge variant={band.variant}>{band.label}</Badge>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Pronunciation isn’t scored from a transcript.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
              <Link href="/progress" className="text-brand hover:underline">
                See your progress
              </Link>
              <Link href={`/reports/${latest.sessionId}`} className="text-brand hover:underline">
                Open the report
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="rounded-xl bg-surface-sunken px-4 py-6 text-center text-sm text-muted-foreground">
              Your first learning report will set the baseline here — every point backed by quotes
              from what you said.
            </p>
            <p className="mt-3 text-center text-xs">
              <Link href="/settings#privacy" className="text-brand hover:underline">
                Reports need transcripts — check your privacy settings
              </Link>
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
