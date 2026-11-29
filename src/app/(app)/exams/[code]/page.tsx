import { ArrowLeft, Clock, Hourglass, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getExam, getScenarios, isExamCode } from "@/exams";
import { ExamRubric, ExamStages, VerificationNotice } from "@/features/exams/exam-format";
import { StartExamButton } from "@/features/exam-runner/start-exam-button";
import { formatMinuteRange } from "@/features/exams/format";
import { getServerEnv } from "@/lib/env/server";
import { RUNNABLE_EXAMS } from "@/server/exam-sessions";
import { requireOnboardedLearner } from "@/server/learner";

export async function generateMetadata({ params }: PageProps<"/exams/[code]">): Promise<Metadata> {
  const { code } = await params;
  return { title: isExamCode(code) ? `${getExam(code).name} speaking test` : "Exam" };
}

async function ExamFormatContent({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  await requireOnboardedLearner(`/exams/${code}`);
  if (!isExamCode(code)) notFound();
  const exam = getExam(code);
  const scenarios = getScenarios(code);

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">{exam.level}</Badge>
          <Badge variant="outline">Definition v{exam.version}</Badge>
        </div>
        <h1 className="font-display text-display-lg">{exam.name} — speaking test</h1>
        <p className="text-muted-foreground" lang="fr">
          {exam.officialTestName}
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <Clock className="size-4" aria-hidden /> Speaking {formatMinuteRange(exam.speakingTime)}
          </li>
          <li className="flex items-center gap-2">
            <Hourglass className="size-4" aria-hidden />
            {exam.preparation.minutes > 0
              ? `Preparation ${exam.preparation.minutes} min`
              : "No preparation"}
          </li>
          <li>
            {scenarios.length} original practice {scenarios.length === 1 ? "scenario" : "scenarios"}
          </li>
        </ul>
      </header>

      <VerificationNotice exam={exam} />

      <section aria-labelledby="format-title" className="space-y-3">
        <h2 id="format-title" className="text-sm font-semibold">
          How the test runs
        </h2>
        <ExamStages exam={exam} />
      </section>

      <ExamRubric exam={exam} />

      <section className="space-y-2 rounded-2xl border bg-card p-5">
        {RUNNABLE_EXAMS.includes(exam.code) ? (
          <>
            <StartExamButton code={exam.code} available={Boolean(getServerEnv().OPENAI_API_KEY)} />
            <p className="text-sm text-muted-foreground">
              About {exam.preparation.minutes + exam.speakingTime.max} minutes with preparation
              {exam.preparation.listenings > 0 ? ", plus listening to the audio document" : ""}. Use
              headphones and a quiet room.
            </p>
          </>
        ) : (
          <>
            <Button disabled>
              <Lock /> Start the simulation
            </Button>
            <p className="text-sm text-muted-foreground">
              The {exam.name} simulation isn’t available on this deployment yet.
            </p>
          </>
        )}
      </section>
    </div>
  );
}

function FormatSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-busy="true" aria-label="Loading exam format">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

export default function ExamFormatPage({ params }: PageProps<"/exams/[code]">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link
          href="/exams"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Exam Center
        </Link>
        <Suspense fallback={<FormatSkeleton />}>
          <ExamFormatContent params={params} />
        </Suspense>
      </div>
    </div>
  );
}
