import { ArrowLeft, FileText, Hourglass } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TEACHER_MODE_INFO } from "@/domain/learning";
import { GenerateReportButton } from "@/features/reports/generate-report-button";
import { ReportView } from "@/features/reports/report-view";
import { formatSessionDate, formatShortDuration, frenchTypography } from "@/lib/utils/format";
import { requireOnboardedLearner } from "@/server/learner";
import { loadSessionReport, type SessionReportData } from "@/server/reports";

export const metadata: Metadata = {
  title: "Lesson report",
  robots: { index: false, follow: false },
};

async function ReportContent({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const { user } = await requireOnboardedLearner(`/reports/${sessionId}`);
  let data: SessionReportData | null;
  try {
    data = await loadSessionReport(user, sessionId);
  } catch {
    return <ErrorState description="We couldn’t load this report right now. Please try again." />;
  }
  if (!data) notFound();
  const { session } = data;

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <p className="text-sm text-muted-foreground">Lesson report</p>
        <h1 className="font-display text-display-lg" lang="fr">
          {frenchTypography(data.title)}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="brand">{session.level}</Badge>
          <Badge variant="outline">{TEACHER_MODE_INFO[session.mode].label}</Badge>
          {session.startedAt ? <span>{formatSessionDate(session.startedAt)}</span> : null}
          {session.durationSeconds ? (
            <span>· {formatShortDuration(session.durationSeconds)}</span>
          ) : null}
        </div>
      </header>

      {session.status !== "completed" ? (
        <EmptyState
          icon={Hourglass}
          title="This lesson isn’t finished"
          description="Your report is written once you end the lesson."
          action={
            session.status === "active" || session.status === "created" ? (
              <Button asChild>
                <Link href={`/classroom/${session.id}`}>Back to the classroom</Link>
              </Button>
            ) : undefined
          }
        />
      ) : data.reportUnreadable ? (
        <ErrorState description="This report was saved in a format we can’t display." />
      ) : data.report ? (
        <ReportView report={data.report} analytics={data.analytics} level={session.level} />
      ) : (
        <EmptyState
          icon={FileText}
          title="No report yet"
          description="Your feedback hasn’t been written for this lesson yet."
          action={<GenerateReportButton sessionId={session.id} />}
        />
      )}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading report">
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-32 rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-40 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export default function ReportPage({ params }: PageProps<"/reports/[sessionId]">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Dashboard
        </Link>
        <Suspense fallback={<ReportSkeleton />}>
          <ReportContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
