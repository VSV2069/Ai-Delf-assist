import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LEARN_AREAS } from "@/domain/learn";
import { AREA_ICONS } from "@/features/learn/area-icons";
import { requireOnboardedLearner } from "@/server/learner";
import { listMaterials, type MaterialSummary } from "@/server/learn";
import { vocabularyOverview, type VocabularyOverview } from "@/server/vocabulary";

export const metadata: Metadata = { title: "Learning Center" };

function AreaCard({
  href,
  title,
  description,
  icon: Icon,
  detail,
}: {
  href: string;
  title: string;
  description: string;
  icon: (typeof AREA_ICONS)[keyof typeof AREA_ICONS];
  detail: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full flex-col gap-3 rounded-2xl border bg-card p-5 transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand-soft">
          <Icon className="size-5 text-brand" aria-hidden />
        </span>
        <span className="space-y-1">
          <span className="flex items-center gap-1.5 font-semibold">
            {title}
            <ArrowRight
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </span>
          <span className="block text-sm text-muted-foreground">{description}</span>
        </span>
        <span className="mt-auto text-xs text-muted-foreground">{detail}</span>
      </Link>
    </li>
  );
}

async function LearnContent() {
  const { user, profile } = await requireOnboardedLearner("/learn");
  let materials: MaterialSummary[];
  let vocabulary: VocabularyOverview;
  try {
    [materials, vocabulary] = await Promise.all([
      listMaterials(LEARN_AREAS.map((area) => area.kind)),
      vocabularyOverview(user, profile.current_level),
    ]);
  } catch {
    return (
      <ErrorState description="We couldn’t load the Learning Center right now. Please refresh in a moment." />
    );
  }
  const level = profile.current_level;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Your level: <Badge variant="brand">{level}</Badge> — each area shows what fits you first.
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LEARN_AREAS.map((area) => {
          const items = materials.filter((item) => item.kind === area.kind);
          const atLevel = items.filter((item) => item.level === level).length;
          return (
            <AreaCard
              key={area.key}
              href={`/learn/${area.key}`}
              title={area.title}
              description={area.description}
              icon={AREA_ICONS[area.key]}
              detail={`${items.length} ${items.length === 1 ? "activity" : "activities"}${atLevel ? ` · ${atLevel} at ${level}` : ""}`}
            />
          );
        })}
        <AreaCard
          href="/learn/vocabulary"
          title="Vocabulary"
          description="Flashcards with spaced repetition: each word comes back just before you forget it."
          icon={AREA_ICONS.vocabulary}
          detail={
            vocabulary.due > 0
              ? `${vocabulary.due} ${vocabulary.due === 1 ? "card" : "cards"} to review now`
              : `${vocabulary.learned} learned · ${vocabulary.newAvailable} new at ${level}`
          }
        />
      </ul>
    </div>
  );
}

function LearnSkeleton() {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      role="status"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: 7 }, (_, index) => (
        <Skeleton key={index} className="h-44 rounded-2xl" />
      ))}
    </div>
  );
}

export default function LearnPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-3">
          <h1 className="font-display text-display-lg">Learning Center</h1>
          <p className="max-w-2xl text-muted-foreground">
            Speaking comes first — and every other skill has a small set of real exercises. All
            texts and recordings are original practice material written for this app.
          </p>
        </header>
        <Suspense fallback={<LearnSkeleton />}>
          <LearnContent />
        </Suspense>
      </div>
    </div>
  );
}
