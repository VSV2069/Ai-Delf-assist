import { ClipboardCheck } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getExam } from "@/exams/catalog";
import { formatSessionDate } from "@/lib/utils/format";
import type { ExamAttemptSummary } from "@/server/exams";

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
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-medium">{getExam(attempt.code).name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatSessionDate(attempt.startedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {attempt.totalScore !== null && attempt.maxScore !== null ? (
                    <span className="tabular text-sm font-semibold">
                      {attempt.totalScore}/{attempt.maxScore}
                    </span>
                  ) : null}
                  <Badge variant={STATUS[attempt.status].variant}>
                    {STATUS[attempt.status].label}
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
