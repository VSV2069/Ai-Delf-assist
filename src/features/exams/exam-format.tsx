import { Info, MessagesSquare, Swords, UserRound } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ExamDefinition } from "@/exams/catalog";

import { formatMinuteRange } from "./format";

export function VerificationNotice({ exam }: { exam: ExamDefinition }) {
  if (exam.verification.status === "verified") return null;
  return (
    <Alert variant="warning">
      <Info aria-hidden />
      <AlertTitle>Format and scoring not yet checked against the official documents</AlertTitle>
      <AlertDescription>
        <p>
          This simulation follows the {exam.name} speaking test as described in secondary sources.
          Items marked “unverified” must not be taken as official until they are re-read from France
          Éducation international’s published grids.
        </p>
        <p>{exam.verification.notes}</p>
      </AlertDescription>
    </Alert>
  );
}

function examinerLine(stage: ExamDefinition["stages"][number]): {
  icon: typeof UserRound;
  text: string;
} {
  if (stage.examiner.role === "role_play") {
    return { icon: MessagesSquare, text: "The examiner plays a character in the situation." };
  }
  if (stage.examiner.challengesCandidate) {
    return { icon: Swords, text: "The examiner questions and may challenge your position." };
  }
  return {
    icon: UserRound,
    text: "The examiner asks neutral questions — no hints, no corrections.",
  };
}

export function ExamStages({ exam }: { exam: ExamDefinition }) {
  return (
    <ol className="space-y-4">
      {exam.preparation.minutes > 0 ? (
        <li>
          <Card className="border-dashed bg-muted/40">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Preparation</CardTitle>
                <Badge variant="outline">{exam.preparation.minutes} min</Badge>
              </div>
              <CardDescription>
                {exam.preparation.beforePreparationEn
                  ? `${exam.preparation.beforePreparationEn} `
                  : ""}
                You prepare{" "}
                {exam.preparation.forStages.length === exam.stages.length
                  ? "the whole test"
                  : `task${exam.preparation.forStages.length > 1 ? "s" : ""} ${exam.preparation.forStages
                      .map((key) => exam.stages.findIndex((stage) => stage.key === key) + 1)
                      .join(" and ")}`}
                {exam.preparation.notesAllowed ? " and may take notes." : "."}
              </CardDescription>
            </CardHeader>
          </Card>
        </li>
      ) : null}
      {exam.stages.map((stage, index) => {
        const examiner = examinerLine(stage);
        return (
          <li key={stage.key}>
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>
                    Task {index + 1} — {stage.title}
                  </CardTitle>
                  <Badge variant="outline">{formatMinuteRange(stage.duration)}</Badge>
                </div>
                <CardDescription lang="fr">{stage.officialName}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>{stage.candidateBriefEn}</p>
                <p className="flex items-center gap-2 text-muted-foreground">
                  <examiner.icon className="size-4 shrink-0" aria-hidden /> {examiner.text}
                </p>
              </CardContent>
            </Card>
          </li>
        );
      })}
    </ol>
  );
}

export function ExamRubric({ exam }: { exam: ExamDefinition }) {
  const levelsOnly = exam.rubric.scoring === "levels_only";
  return (
    <Card>
      <CardHeader>
        <CardTitle>How it is scored</CardTitle>
        <CardDescription>
          {levelsOnly
            ? `Official points per criterion are not confirmed, so the simulator gives a performance level for each criterion and no total (the official test is out of ${exam.rubric.maxScore}).`
            : `Out of ${exam.rubric.maxScore}. In the real diploma, a score below ${exam.rubric.eliminatoryMark}/${exam.rubric.maxScore} on this test is eliminatory.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Scrollable on phones: focusable so keyboard users can scroll it. */}
        <div
          className="overflow-x-auto rounded-md focus-visible:outline-2 focus-visible:outline-ring"
          tabIndex={0}
          role="region"
          aria-label={`Scoring criteria for the ${exam.name} (scrollable)`}
        >
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">
              Scoring criteria for the {exam.name} speaking test
            </caption>
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Criterion
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Performance levels
                </th>
                <th scope="col" className="py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {exam.rubric.criteria.map((criterion) => (
                <tr key={criterion.key}>
                  <th scope="row" className="py-3 pr-4 align-top font-medium">
                    {criterion.label}
                    <span className="block text-xs font-normal text-muted-foreground" lang="fr">
                      {criterion.officialLabel}
                    </span>
                  </th>
                  <td className="py-3 pr-4 align-top">
                    <ul className="flex flex-wrap gap-1.5">
                      {criterion.levels.map((level) => (
                        <li key={level.label}>
                          <Badge variant="secondary" lang="fr">
                            {level.label}
                            {level.points !== null ? ` · ${level.points}` : ""}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="py-3 align-top">
                    <Badge variant={criterion.verification === "verified" ? "success" : "warning"}>
                      {criterion.verification === "verified" ? "Verified" : "Unverified"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
