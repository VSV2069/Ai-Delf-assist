"use client";

import { CheckCircle2, Eye } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { SrsGrade } from "@/domain/srs";
import type { Flashcard } from "@/server/vocabulary";

import { reviewCardAction } from "./vocabulary-actions";

const GRADES: { grade: SrsGrade; label: string; hint: string; variant: "outline" | "default" }[] = [
  { grade: "again", label: "Again", hint: "I didn’t know it", variant: "outline" },
  { grade: "hard", label: "Hard", hint: "With effort", variant: "outline" },
  { grade: "good", label: "Good", hint: "I knew it", variant: "default" },
  { grade: "easy", label: "Easy", hint: "Instantly", variant: "outline" },
];

const GENDER: Record<string, string> = {
  m: "masculine",
  f: "feminine",
  "m/f": "masculine or feminine",
};

/**
 * Flashcard review (spaced repetition). Each grade is saved to the learner's
 * own progress; cards graded "Again" come back at the end of this session.
 */
export function Flashcards({ cards }: { cards: readonly Flashcard[] }) {
  const [queue, setQueue] = useState<Flashcard[]>(() => [...cards]);
  const [revealed, setRevealed] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const total = cards.length;
  const card = queue[0];

  if (total === 0) {
    return (
      <p className="rounded-xl bg-surface-sunken px-4 py-6 text-center text-sm text-muted-foreground">
        Nothing to review right now — come back later, or explore{" "}
        <Link href="/learn/reading" className="text-brand hover:underline">
          reading
        </Link>{" "}
        for new words in context.
      </p>
    );
  }

  if (!card) {
    return (
      <div role="status" className="space-y-3 rounded-2xl border bg-card p-6 text-center">
        <CheckCircle2 className="mx-auto size-8 text-success" aria-hidden />
        <p className="font-semibold">Session complete — {reviewed} reviews.</p>
        <p className="text-sm text-muted-foreground">
          Each word will come back just before you are likely to forget it.
        </p>
      </div>
    );
  }

  const grade = (value: SrsGrade) => {
    setError(null);
    startTransition(async () => {
      const result = await reviewCardAction(card.itemId, value);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setReviewed((count) => count + 1);
      setRevealed(false);
      setQueue((current) => {
        const [first, ...rest] = current;
        return value === "again" && first ? [...rest, { ...first, status: "learning" }] : rest;
      });
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>
            {queue.length} {queue.length === 1 ? "card" : "cards"} left
          </span>
          <span>{reviewed} reviewed</span>
        </div>
        <Progress value={(Math.min(reviewed, total) / total) * 100} aria-label="Session progress" />
      </div>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            {card.level ? <Badge variant="outline">{card.level}</Badge> : null}
            {card.status === "new" ? <Badge variant="brand">New word</Badge> : null}
            <span className="text-xs text-muted-foreground">
              {card.partOfSpeech}
              {card.gender ? ` · ${GENDER[card.gender] ?? card.gender}` : ""}
            </span>
          </div>
          <CardTitle className="font-display text-4xl font-medium" lang="fr">
            {card.lemma}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {revealed ? (
            <div className="space-y-2" aria-live="polite">
              <p className="text-lg font-semibold">{card.translationEn}</p>
              {card.exampleFr ? (
                <p className="text-sm">
                  <span lang="fr">{card.exampleFr}</span>
                  {card.exampleEn ? (
                    <span className="block text-muted-foreground">{card.exampleEn}</span>
                  ) : null}
                </p>
              ) : null}
            </div>
          ) : (
            <Button variant="outline" onClick={() => setRevealed(true)}>
              <Eye /> Show the answer
            </Button>
          )}
          {revealed ? (
            <div className="space-y-2">
              <p className="text-sm font-medium">How well did you know it?</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {GRADES.map((item) => (
                  <Button
                    key={item.grade}
                    variant={item.variant}
                    disabled={pending}
                    onClick={() => grade(item.grade)}
                    className="h-auto flex-col py-2"
                  >
                    <span>{item.label}</span>
                    <span className="text-xs font-normal opacity-80">{item.hint}</span>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
          {error ? (
            <Alert variant="warning">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
