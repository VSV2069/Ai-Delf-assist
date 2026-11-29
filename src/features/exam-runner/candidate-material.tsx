import { FileText, KeyRound, MessagesSquare } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CandidateMaterial } from "@/exams/candidate";
import { frenchTypography } from "@/lib/utils/format";

/** The candidate's card or document for a task (never examiner-only material). */
export function CandidateMaterialCard({
  material,
  title,
}: {
  material: CandidateMaterial;
  title: string;
}) {
  switch (material.type) {
    case "role_play":
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessagesSquare className="size-4 text-brand" aria-hidden /> {title}
            </CardTitle>
            <CardDescription>Your role-play card</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p lang="fr" className="leading-relaxed font-medium">
              {material.situationFr}
            </p>
            <details className="text-muted-foreground">
              <summary className="cursor-pointer">In English</summary>
              <p className="mt-1">{material.situationEn}</p>
            </details>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {material.goalsEn.map((goal) => (
                <li key={goal}>{goal}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      );
    case "document":
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-brand" aria-hidden /> {title}
            </CardTitle>
            <CardDescription lang="fr">{material.taskFr}</CardDescription>
          </CardHeader>
          <CardContent>
            <article lang="fr" className="space-y-2 rounded-xl border bg-background p-4">
              <h3 className="font-display text-lg font-medium">
                {frenchTypography(material.title)}
              </h3>
              <p className="leading-relaxed">{frenchTypography(material.body)}</p>
              <p className="text-xs text-muted-foreground">{material.sourceLabel}</p>
            </article>
          </CardContent>
        </Card>
      );
    case "keyword_cards":
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-brand" aria-hidden /> {title}
            </CardTitle>
            <CardDescription>Ask the examiner questions using these cards.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-wrap gap-2" lang="fr">
              {material.cardsFr.map((card) => (
                <li
                  key={card}
                  className="rounded-lg border bg-background px-3 py-1.5 text-sm font-medium"
                >
                  {card}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      );
    case "topic":
      return (
        <Card>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription lang="fr">{material.subjectFr}</CardDescription>
          </CardHeader>
        </Card>
      );
    case "dossier":
      return (
        <Card>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription lang="fr">{material.questionFr}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {material.documents.map((document) => (
              <article
                key={document.title}
                lang="fr"
                className="space-y-1 rounded-xl border bg-background p-4 text-sm"
              >
                <h3 className="font-medium">{frenchTypography(document.title)}</h3>
                <p className="leading-relaxed">{document.body}</p>
              </article>
            ))}
          </CardContent>
        </Card>
      );
    case "audio_document":
      return (
        <Card>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>
              Audio document: <span lang="fr">{material.titleFr}</span> (heard before preparing; no
              transcript, as in the test).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm" lang="fr">
              {material.taskFr}
            </p>
          </CardContent>
        </Card>
      );
  }
}
