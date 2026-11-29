import { Clock, Flame, GraduationCap, Mic } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CEFR_LEVEL_INFO } from "@/domain/cefr";
import { LEARNING_OBJECTIVE_LABELS } from "@/domain/learning";
import { isExamObjective } from "@/domain/onboarding";
import {
  PerformanceCard,
  QuickActions,
  RecentSessions,
  RecommendationCard,
  WeaknessesCard,
  WeeklyGoalCard,
} from "@/features/dashboard/dashboard-sections";
import { StatTile } from "@/features/dashboard/stat-tile";
import { getServerEnv } from "@/lib/env/server";
import { daysUntil, formatDuration } from "@/lib/utils/format";
import { getDashboardData } from "@/server/dashboard";
import { getActiveGoal, requireOnboardedLearner } from "@/server/learner";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const { user, profile } = await requireOnboardedLearner("/dashboard");
  const goal = await getActiveGoal(user);

  let data;
  try {
    data = await getDashboardData(user, {
      level: profile.current_level,
      mainDifficulty: goal?.main_difficulty ?? null,
    });
  } catch {
    return (
      <ErrorState description="We couldn’t load your progress right now. Please refresh in a moment." />
    );
  }

  const { stats } = data;
  // No sessions are created that could never connect (see StartSessionButton).
  const classroomAvailable = Boolean(getServerEnv().OPENAI_API_KEY);
  const examDays =
    goal?.target_exam_date && isExamObjective(goal.objective)
      ? daysUntil(goal.target_exam_date)
      : null;

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground" lang="fr">
            Bonjour,
          </p>
          <h1 className="font-display text-display-lg">{profile.display_name ?? "there"}</h1>
        </div>
        {goal ? (
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {LEARNING_OBJECTIVE_LABELS[goal.objective]}
            <Badge variant="brand">
              {profile.current_level} → {profile.target_level}
            </Badge>
            {examDays !== null && examDays >= 0 ? (
              <Badge variant="outline">Exam in {examDays} days</Badge>
            ) : null}
          </p>
        ) : null}
      </header>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          icon={GraduationCap}
          label="Current level"
          value={profile.current_level}
          caption={`${CEFR_LEVEL_INFO[profile.current_level].name} · target ${profile.target_level}`}
        />
        <StatTile
          icon={Flame}
          label="Streak"
          value={`${stats.current_streak_days} ${stats.current_streak_days === 1 ? "day" : "days"}`}
          caption={
            stats.current_streak_days > 0 ? "Keep it going today" : "Practise today to start one"
          }
        />
        <StatTile
          icon={Mic}
          label="Speaking time"
          value={formatDuration(stats.total_speaking_seconds)}
          caption={`${formatDuration(stats.total_session_seconds)} in sessions`}
        />
        <StatTile
          icon={Clock}
          label="Completed"
          value={stats.completed_lessons}
          caption={`lessons · ${stats.completed_exams} exam simulations`}
        />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <RecommendationCard
          recommendation={data.recommendation}
          classroomAvailable={classroomAvailable}
        />
        <WeeklyGoalCard
          weekSeconds={stats.week_session_seconds}
          goalMinutes={goal?.weekly_minutes_goal ?? 120}
        />
      </div>

      <QuickActions classroomAvailable={classroomAvailable} />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <RecentSessions sessions={data.recentSessions} />
        <div className="space-y-6">
          <WeaknessesCard weaknesses={data.weaknesses} />
          <PerformanceCard latest={data.latestSkills} />
        </div>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" role="status" aria-busy="true" aria-label="Loading your dashboard">
      <div className="space-y-3">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-10 w-56" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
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
