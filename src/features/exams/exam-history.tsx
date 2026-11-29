import { ChevronRight, ClipboardCheck } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getExam } from "@/exams/catalog";
import { formatSessionDate } from "@/lib/utils/format";
import type { ExamAttemptSummary } from "@/server/exams";

function points(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Short label for the practice estimate (partial estimates say so). */
export function scoreLabel(attempt: ExamAttemptSummary): string | null {
  const { score } = attempt;
  if (!score) return null;
  if (score.levelsOnly) return "Levels only";
  if (score.complete && attempt.totalScore !== null)
    return `${points(attempt.totalScore)}/${points(score.maxScore)}`;
  if (score.assessedMax > 0)
    return `${points(score.assessedPoints)}/${points(score.assessedMax)} partial`;
  return "Not rated";
}

const STATUS = {
  in_progress: { label: "In progress", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  abandoned: { label: "Ended early", variant: "secondary" },
} as const;

export function ExamHistory({ attempts }: { attempts: ExamAttemptSummary[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your simulations</CardTitle>
      </CardHeader>
      <CardContent>
        {attempts.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No simulations yet"
            description="Your practice exams and their AI feedback will appear here."
            className="py-8"
          />
        ) : (
          <ul className="divide-y">
            {attempts.map((attempt) => {
              const name = getExam(attempt.code).name;
              const label = scoreLabel(attempt);
              return (
                <li key={attempt.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    {attempt.status === "completed" ? (
                      <Link
                        href={`/reports/${attempt.sessionId}`}
                        aria-label={`${name} — ${formatSessionDate(attempt.startedAt)} — open report`}
                        className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
                      >
                        {name}
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                      </Link>
                    ) : (
                      <p className="font-medium">{name}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatSessionDate(attempt.startedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {label ? (
                      <span className="tabular text-sm font-semibold" title="Practice estimate">
                        {label}
                      </span>
                    ) : null}
                    <Badge variant={STATUS[attempt.status].variant}>
                      {STATUS[attempt.status].label}
                    </Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
