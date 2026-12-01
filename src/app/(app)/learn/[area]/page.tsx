import { ArrowLeft, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CEFR_LEVELS } from "@/domain/cefr";
import { learnArea, type LearnArea } from "@/domain/learn";
import { AREA_ICONS } from "@/features/learn/area-icons";
import { frenchTypography } from "@/lib/utils/format";
import { requireOnboardedLearner } from "@/server/learner";
import { listMaterials, type MaterialSummary } from "@/server/learn";

export const metadata: Metadata = { title: "Learning Center" };

async function AreaContent({ area }: { area: LearnArea }) {
  const { profile } = await requireOnboardedLearner(`/learn/${area.key}`);
  let items: MaterialSummary[];
  try {
    items = await listMaterials([area.kind]);
  } catch {
    return (
      <ErrorState description="We couldn’t load these activities right now. Please refresh in a moment." />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        icon={AREA_ICONS[area.key]}
        title="Nothing here yet"
        description="New activities are added to the catalogue regularly."
      />
    );
  }
  const level = profile.current_level;
  const levels = CEFR_LEVELS.filter((candidate) => items.some((item) => item.level === candidate));
  const countAt = (candidate: string) => items.filter((item) => item.level === candidate).length;
  return (
    <div className="space-y-8">
      <nav aria-label="Jump to a level" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">
          {items.length} {items.length === 1 ? "activity" : "activities"} · Jump to
        </span>
        {levels.map((candidate) => (
          <a
            key={candidate}
            href={`#level-${candidate}`}
            className="rounded-full border px-3 py-1 font-medium transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-current={candidate === level ? "true" : undefined}
          >
            {candidate} <span className="text-muted-foreground">({countAt(candidate)})</span>
          </a>
        ))}
      </nav>
      {levels.map((candidate) => (
        <section
          key={candidate}
          aria-labelledby={`level-${candidate}-title`}
          className="scroll-mt-24 space-y-3"
          id={`level-${candidate}`}
        >
          <h2
            id={`level-${candidate}-title`}
            className="flex items-center gap-2 text-sm font-semibold"
          >
            <Badge variant={candidate === level ? "brand" : "outline"}>{candidate}</Badge>
            <span className="text-muted-foreground">
              {countAt(candidate)} {countAt(candidate) === 1 ? "activity" : "activities"}
              {candidate === level ? " · Your level" : ""}
            </span>
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items
              .filter((item) => item.level === candidate)
              .map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/learn/${area.key}/${item.slug}`}
                    className="flex h-full flex-col gap-1 rounded-2xl border bg-card p-4 transition-colors hover:border-brand/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="font-medium" lang="fr">
                      {frenchTypography(item.title)}
                    </span>
                    <span className="text-sm text-muted-foreground">{item.summary}</span>
                    {item.estimatedMinutes ? (
                      <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs text-muted-foreground">
                        <Clock className="size-3.5" aria-hidden /> {item.estimatedMinutes} min
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

async function AreaView({ params }: { params: Promise<{ area: string }> }) {
  const { area: key } = await params;
  const area = learnArea(key);
  if (!area) notFound();
  const Icon = AREA_ICONS[area.key];
  return (
    <>
      <header className="space-y-2">
        <h1 className="flex items-center gap-3 font-display text-display-lg">
          <Icon className="size-8 text-brand" aria-hidden /> {area.title}
        </h1>
        <p className="max-w-2xl text-muted-foreground">{area.description}</p>
      </header>
      <AreaContent area={area} />
    </>
  );
}

export default function AreaPage({ params }: PageProps<"/learn/[area]">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden /> Learning Center
        </Link>
        <Suspense fallback={<Skeleton className="h-64 rounded-2xl" />}>
          <AreaView params={params} />
        </Suspense>
      </div>
    </div>
  );
}
