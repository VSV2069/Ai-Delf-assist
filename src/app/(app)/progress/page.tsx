import { AudioLines, LineChart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { StartSessionButton } from "@/features/classroom/start-session-button";
import {
  ChartCard,
  SessionCharts,
  SkillsTable,
  SummaryTiles,
  weekPoints,
} from "@/features/progress/progress-sections";
import { getServerEnv } from "@/lib/env/server";
import { requireOnboardedLearner } from "@/server/learner";
import { loadProgress, type ProgressData } from "@/server/progress";

export const metadata: Metadata = { title: "Progress" };

async function ProgressContent() {
  const { user } = await requireOnboardedLearner("/progress");
  let data: ProgressData;
  try {
    data = await loadProgress(user);
  } catch {
    return (
      <ErrorState description="We couldn’t load your progress right now. Please refresh in a moment." />
    );
  }
  if (data.summary.sessions === 0 && data.skills.length === 0) {
    return (
      <EmptyState
        icon={LineChart}
        title="No sessions yet"
        description="Your charts start after your first finished lesson — every number comes from your own sessions."
        action={
          <StartSessionButton
            input={{ kind: "practice" }}
            label="Practise speaking"
            available={Boolean(getServerEnv().OPENAI_API_KEY)}
          />
        }
      />
    );
  }
  return (
    <div className="space-y-8">
      <SummaryTiles data={data} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Speaking time per week"
          description="Minutes you spoke in your sessions, over the last 8 weeks."
        >
          <TrendChart
            kind="column"
            title="Speaking time per week"
            unit="min"
            decimals={1}
            points={weekPoints(data.speakingPerWeek)}
          />
        </ChartCard>
        <ChartCard
          title="Mistakes per week"
          description={
            "Mistakes from your lesson reports (clearly heard words only), over the last 8 weeks."
          }
        >
          <TrendChart
            kind="column"
            title="Mistakes per week"
            unit="mistakes"
            points={weekPoints(data.mistakesPerWeek)}
          />
          <p className="mt-3 text-sm">
            <Link href="/mistakes" className="font-medium text-brand hover:underline">
              Review your mistakes
            </Link>
          </p>
        </ChartCard>
      </div>
      {data.trends.length > 0 ? <SessionCharts data={data} /> : null}
      <ChartCard
        title="Skills over your last reports"
        description="Each skill compared with your level, as judged in your validated lesson reports."
      >
        {data.skills.length > 0 ? (
          <SkillsTable data={data} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Your first lesson report will add a column here.
          </p>
        )}
        <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
          <AudioLines className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Pronunciation isn’t scored from a transcript. During a lesson, ask “How is my
          pronunciation?” in the Assistant tab for the teacher’s impression.
        </p>
      </ChartCard>
    </div>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading progress">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}

export default function ProgressPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-3">
          <h1 className="font-display text-display-lg">Your progress</h1>
          <p className="max-w-2xl text-muted-foreground">
            How your speaking develops, session after session.
          </p>
          <Alert>
            <AlertDescription>
              Every chart comes from your own stored data: timings measured on your device during
              lessons, and your validated reports. Nothing is estimated or filled in.
            </AlertDescription>
          </Alert>
        </header>
        <Suspense fallback={<ProgressSkeleton />}>
          <ProgressContent />
        </Suspense>
      </div>
    </div>
  );
}
