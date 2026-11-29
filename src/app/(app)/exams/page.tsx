import { Info } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { REPORT_DISCLAIMER } from "@/domain/reports";
import { EXAMS } from "@/exams";
import { ExamCard } from "@/features/exams/exam-card";
import { ExamHistory } from "@/features/exams/exam-history";
import { listExamAttempts, type ExamAttemptSummary } from "@/server/exams";
import { requireOnboardedLearner } from "@/server/learner";

export const metadata: Metadata = { title: "Exam Center" };

async function ExamCenterContent() {
  const { user, profile } = await requireOnboardedLearner("/exams");
  let attempts: ExamAttemptSummary[] | null;
  try {
    attempts = await listExamAttempts(user);
  } catch {
    attempts = null;
  }
  return (
    <div className="space-y-8">
      <section aria-labelledby="levels-title" className="space-y-3">
        <h2 id="levels-title" className="text-sm font-semibold">
          Speaking tests by level
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {EXAMS.map((exam) => (
            <li key={exam.code} className="flex">
              <div className="flex w-full flex-col [&>*]:flex-1">
                <ExamCard exam={exam} recommended={exam.level === profile.target_level} />
              </div>
            </li>
          ))}
        </ul>
      </section>
      {attempts ? (
        <ExamHistory attempts={attempts} />
      ) : (
        <ErrorState description="We couldn’t load your simulations right now. Please refresh in a moment." />
      )}
    </div>
  );
}

function ExamCenterSkeleton() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      role="status"
      aria-busy="true"
      aria-label="Loading exams"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton key={index} className="h-56 rounded-2xl" />
      ))}
    </div>
  );
}

export default function ExamCenterPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-3">
          <h1 className="font-display text-display-lg">Exam Center</h1>
          <p className="max-w-2xl text-muted-foreground">
            Practise the DELF and DALF speaking tests with an AI examiner: real timings, neutral
            examiner behaviour and feedback against each criterion.
          </p>
          <Alert>
            <Info aria-hidden />
            <AlertDescription>{REPORT_DISCLAIMER}</AlertDescription>
          </Alert>
        </header>
        <Suspense fallback={<ExamCenterSkeleton />}>
          <ExamCenterContent />
        </Suspense>
      </div>
    </div>
  );
}
