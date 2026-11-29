import { ArrowLeft, Layers } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Flashcards } from "@/features/learn/flashcards";
import { requireOnboardedLearner } from "@/server/learner";
import {
  reviewQueue,
  vocabularyOverview,
  type Flashcard,
  type VocabularyOverview,
} from "@/server/vocabulary";

export const metadata: Metadata = { title: "Vocabulary" };

async function VocabularyContent() {
  const { user, profile } = await requireOnboardedLearner("/learn/vocabulary");
  let cards: Flashcard[];
  let overview: VocabularyOverview;
  try {
    [cards, overview] = await Promise.all([
      reviewQueue(user, profile.current_level),
      vocabularyOverview(user, profile.current_level),
    ]);
  } catch {
    return (
      <ErrorState description="We couldn’t load your flashcards right now. Please refresh in a moment." />
    );
  }
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-3 gap-3 text-center">
        {[
          ["Due now", overview.due],
          ["Learned", overview.learned],
          [`New at ${profile.current_level}`, overview.newAvailable],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border bg-card p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="tabular text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <Flashcards cards={cards} />
    </div>
  );
}

export default function VocabularyPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Learning Center
        </Link>
        <header className="space-y-2">
          <h1 className="flex items-center gap-3 font-display text-display-lg">
            <Layers className="size-8 text-brand" aria-hidden /> Vocabulary
          </h1>
          <p className="text-muted-foreground">
            Say the meaning to yourself, then check. Your answers decide when each word comes back.
          </p>
        </header>
        <Suspense fallback={<Skeleton className="h-80 rounded-2xl" />}>
          <VocabularyContent />
        </Suspense>
      </div>
    </div>
  );
}
