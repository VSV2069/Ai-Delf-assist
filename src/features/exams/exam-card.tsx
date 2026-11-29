import { ArrowRight, Clock, Hourglass, ListChecks } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ExamDefinition } from "@/exams/catalog";
import { cn } from "@/lib/utils/cn";

import { formatMinuteRange } from "./format";

export function ExamCard({ exam, recommended }: { exam: ExamDefinition; recommended: boolean }) {
  return (
    <Card className={cn("flex flex-col", recommended && "border-brand/40 ring-1 ring-brand/30")}>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="brand">{exam.level}</Badge>
          {recommended ? <Badge variant="success">Your target</Badge> : null}
        </div>
        <CardTitle className="font-display text-2xl font-medium">{exam.name}</CardTitle>
        <CardDescription lang="fr">{exam.officialTestName}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto space-y-4">
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            <Clock className="size-4" aria-hidden /> Speaking:{" "}
            {formatMinuteRange(exam.speakingTime)}
          </li>
          <li className="flex items-center gap-2">
            <Hourglass className="size-4" aria-hidden />
            {exam.preparation.minutes > 0
              ? `Preparation: ${exam.preparation.minutes} min`
              : "No preparation time"}
          </li>
          <li className="flex items-center gap-2">
            <ListChecks className="size-4" aria-hidden /> {exam.stages.length}{" "}
            {exam.stages.length === 1 ? "task" : "tasks"} · scored /{exam.rubric.maxScore}
          </li>
        </ul>
        <Link
          href={`/exams/${exam.code}`}
          aria-label={`See the format of the ${exam.name}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
        >
          See the format
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </CardContent>
    </Card>
  );
}
