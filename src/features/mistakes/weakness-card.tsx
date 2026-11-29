import { ArrowRight, CalendarClock, FileText } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isLanguageRuleKey } from "@/domain/language-rules";
import type { RuleWeakness, WeaknessStatus } from "@/domain/weaknesses";
import { StartSessionButton } from "@/features/classroom/start-session-button";
import { formatSessionDate } from "@/lib/utils/format";
import type { PracticeLesson } from "@/server/mistakes";

export const STATUS_INFO: Record<
  WeaknessStatus,
  { label: string; variant: "warning" | "brand" | "secondary" | "success" | "outline" }
> = {
  recurring: { label: "Keeps coming back", variant: "warning" },
  new: { label: "New", variant: "brand" },
  occasional: { label: "Now and then", variant: "secondary" },
  improving: { label: "Getting better", variant: "success" },
  not_recent: { label: "Not seen for 2 weeks", variant: "outline" },
};

function times(count: number) {
  return count === 1 ? "once" : `${count} times`;
}

export function WeaknessCard({
  weakness,
  lesson,
  classroomAvailable,
}: {
  weakness: RuleWeakness;
  lesson: PracticeLesson | undefined;
  classroomAvailable: boolean;
}) {
  const status = STATUS_INFO[weakness.status];
  return (
    <li>
      <Card className="h-full">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{weakness.label}</CardTitle>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              {weakness.recent > 0
                ? `${times(weakness.recent)} in the last 2 weeks`
                : "Not in the last 2 weeks"}
              {weakness.previous > 0 ? ` (${times(weakness.previous)} the 2 weeks before)` : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden /> Last seen{" "}
              {formatSessionDate(weakness.lastSeen)}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <ul className="divide-y rounded-xl border" aria-label={`Examples — ${weakness.label}`}>
            {weakness.examples.map((example) => (
              <li
                key={`${example.createdAt}:${example.original}`}
                className="space-y-1 px-3 py-2.5"
              >
                <p className="flex flex-wrap items-center gap-1.5" lang="fr">
                  <span className="text-muted-foreground line-through decoration-destructive/60">
                    {example.original}
                  </span>
                  <ArrowRight className="size-3.5 text-muted-foreground" aria-label="becomes" />
                  <span className="font-medium">{example.corrected}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {example.explanation}{" "}
                  <Link
                    href={`/reports/${example.sessionId}`}
                    className="inline-flex items-center gap-0.5 font-medium text-brand hover:underline"
                  >
                    <FileText className="size-3" aria-hidden /> Report
                  </Link>
                </p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            {lesson ? (
              <StartSessionButton
                input={{ kind: "lesson", materialId: lesson.id }}
                label={`Lesson: ${lesson.title}`}
                available={classroomAvailable}
                variant="brand"
              />
            ) : null}
            {isLanguageRuleKey(weakness.ruleKey) ? (
              <StartSessionButton
                input={{ kind: "practice", focusRuleKey: weakness.ruleKey }}
                label="Practise in conversation"
                available={classroomAvailable}
                variant="outline"
              />
            ) : (
              <p className="text-xs text-muted-foreground">
                This point isn’t in our rule list yet, so there’s no targeted practice — free
                conversation helps.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
}
