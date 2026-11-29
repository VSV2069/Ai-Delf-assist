import {
  CheckCircle2,
  ClipboardCheck,
  Gauge,
  Lightbulb,
  MessageSquareQuote,
  TrendingDown,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { examScoreSummary, type CriterionStatus, type StoredCriterion } from "@/ai/exam/evaluation";
import { formatClock, type StageTiming } from "@/ai/exam/exam-machine";
import type { ExamDefinition } from "@/exams/catalog";
import type { ExamEvaluationView } from "@/server/exam-reports";

const STATUS: Record<
  CriterionStatus,
  { label: string; variant: "brand" | "secondary" | "outline" | "warning" }
> = {
  rated: { label: "Rated", variant: "brand" },
  insufficient_evidence: { label: "Not enough to judge", variant: "secondary" },
  not_assessable: { label: "Not assessed", variant: "outline" },
  not_reached: { label: "Task not reached", variant: "warning" },
};

const STATUS_HELP: Partial<Record<CriterionStatus, string>> = {
  insufficient_evidence:
    "There wasn’t enough clearly heard speech to rate this criterion, so no level is given.",
  not_assessable: "A text transcript can’t judge pronunciation, so we don’t pretend to.",
  not_reached: "The simulation ended before this task.",
};

function formatPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function ScoreCard({ evaluation }: { evaluation: ExamEvaluationView }) {
  const summary = examScoreSummary(evaluation.criteria, evaluation.maxScore);
  let headline: string;
  let detail: string;
  if (summary.levelsOnly) {
    headline = "Performance levels only";
    detail =
      "The points for this test aren’t confirmed in our sources, so we show a level per criterion and no score.";
  } else if (summary.complete && evaluation.totalScore !== null) {
    headline = `${formatPoints(evaluation.totalScore)} / ${formatPoints(evaluation.maxScore)}`;
    detail = "Practice estimate on every criterion of the grid.";
  } else if (summary.assessedMax > 0) {
    headline = `${formatPoints(summary.assessedPoints)} / ${formatPoints(summary.assessedMax)}`;
    detail = `Partial practice estimate on the criteria we could rate (the full grid is out of ${formatPoints(summary.maxScore)}). No overall score is given because some criteria — at least pronunciation — can’t be judged from a transcript.`;
  } else {
    headline = "Not rated";
    detail = "There wasn’t enough clearly heard speech to rate any criterion.";
  }
  return (
    <Card className="border-brand/30 bg-brand-soft/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Gauge className="size-4 text-brand" aria-hidden /> Practice estimate
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="tabular font-display text-display-md" data-testid="exam-score">
          {headline}
        </p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function CriterionCard({
  criterion,
  evidenceHidden,
}: {
  criterion: StoredCriterion;
  evidenceHidden: boolean;
}) {
  const status = STATUS[criterion.status];
  return (
    <li>
      <Card className="h-full">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{criterion.label}</CardTitle>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <CardDescription lang="fr">{criterion.officialLabel}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {criterion.status === "rated" ? (
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-semibold" lang="fr">
                {criterion.levelLabel}
              </span>
              {criterion.points !== null && criterion.maxPoints !== null ? (
                <span className="tabular text-muted-foreground">
                  {formatPoints(criterion.points)} / {formatPoints(criterion.maxPoints)} pts
                </span>
              ) : null}
            </p>
          ) : (
            <p className="text-muted-foreground">{STATUS_HELP[criterion.status]}</p>
          )}
          {criterion.justification ? <p>{criterion.justification}</p> : null}
          {criterion.evidence.length > 0 ? (
            <ul className="space-y-1.5" aria-label="What you said">
              {criterion.evidence.map((quote) => (
                <li
                  key={quote}
                  className="flex gap-2 border-l-2 border-brand/40 pl-3 text-muted-foreground"
                >
                  <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  <q lang="fr">{quote}</q>
                </li>
              ))}
            </ul>
          ) : criterion.status === "rated" && evidenceHidden ? (
            <p className="text-xs text-muted-foreground">
              Checked against what you said; quotes aren’t kept because transcripts are off.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </li>
  );
}

function ListCard({
  title,
  icon: Icon,
  items,
  empty,
}: {
  title: string;
  icon: typeof CheckCircle2;
  items: string[];
  empty: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-brand" aria-hidden /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length > 0 ? (
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{empty}</p>
        )}
      </CardContent>
    </Card>
  );
}

export function StageTimingsCard({
  exam,
  timings,
}: {
  exam: ExamDefinition;
  timings: StageTiming[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="size-4 text-brand" aria-hidden /> Tasks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {exam.stages.map((stage, index) => {
            const timing = timings.find((item) => item.stageKey === stage.key);
            const seconds =
              timing?.endedAt != null
                ? Math.round((Date.parse(timing.endedAt) - Date.parse(timing.startedAt)) / 1000)
                : null;
            return (
              <li key={stage.key} className="flex justify-between gap-4 py-2">
                <span>
                  Task {index + 1} — {stage.title}{" "}
                  <span className="text-muted-foreground">
                    ({stage.duration.min}–{stage.duration.max} min)
                  </span>
                </span>
                <span className="tabular text-muted-foreground">
                  {timing ? (seconds === null ? "—" : formatClock(seconds * 1000)) : "Not reached"}
                </span>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

export function ExamReportView({
  exam,
  evaluation,
}: {
  exam: ExamDefinition;
  evaluation: ExamEvaluationView;
}) {
  const rated = evaluation.criteria.filter((criterion) => criterion.status === "rated");
  const evidenceHidden = rated.length > 0 && rated.every((item) => item.evidence.length === 0);
  return (
    <div className="space-y-6">
      <ScoreCard evaluation={evaluation} />
      <section aria-labelledby="criteria-title" className="space-y-3">
        <h2 id="criteria-title" className="text-sm font-semibold">
          Criteria of the {exam.name} grid
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {evaluation.criteria.map((criterion) => (
            <CriterionCard
              key={criterion.key}
              criterion={criterion}
              evidenceHidden={evidenceHidden}
            />
          ))}
        </ul>
      </section>
      <div className="grid gap-6 lg:grid-cols-3">
        <ListCard
          title="Strengths"
          icon={CheckCircle2}
          items={evaluation.strengths}
          empty="Speak a little longer next time."
        />
        <ListCard
          title="Weaknesses"
          icon={TrendingDown}
          items={evaluation.weaknesses}
          empty="Nothing specific this time."
        />
        <ListCard
          title="Before the real exam"
          icon={Lightbulb}
          items={evaluation.recommendations}
          empty="Try another simulation to get recommendations."
        />
      </div>
    </div>
  );
}
