import { Info, Repeat2 } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { RuleWeakness } from "@/domain/weaknesses";
import { StartSessionButton } from "@/features/classroom/start-session-button";
import { WeaknessCard } from "@/features/mistakes/weakness-card";
import { getServerEnv } from "@/lib/env/server";
import { requireOnboardedLearner } from "@/server/learner";
import { loadMistakes, MISTAKE_HISTORY_DAYS, type MistakesData } from "@/server/mistakes";

export const metadata: Metadata = { title: "Review mistakes" };

function Group({
  id,
  title,
  description,
  items,
  data,
  classroomAvailable,
}: {
  id: string;
  title: string;
  description: string;
  items: RuleWeakness[];
  data: MistakesData;
  classroomAvailable: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="space-y-1">
        <h2 id={id} className="text-sm font-semibold">
          {title} <span className="tabular text-muted-foreground">({items.length})</span>
        </h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <ul className="grid gap-4 lg:grid-cols-2">
        {items.map((weakness) => (
          <WeaknessCard
            key={weakness.ruleKey}
            weakness={weakness}
            lesson={data.lessons[weakness.ruleKey]}
            classroomAvailable={classroomAvailable}
          />
        ))}
      </ul>
    </section>
  );
}

async function MistakesContent() {
  const { user } = await requireOnboardedLearner("/mistakes");
  const classroomAvailable = Boolean(getServerEnv().OPENAI_API_KEY);
  let data: MistakesData;
  try {
    data = await loadMistakes(user);
  } catch {
    return (
      <ErrorState description="We couldn’t load your mistakes right now. Please refresh in a moment." />
    );
  }
  if (data.weaknesses.length === 0) {
    return (
      <EmptyState
        icon={Repeat2}
        title="No mistakes recorded yet"
        description="After each lesson, the mistakes from your report appear here, grouped by grammar point."
        action={
          <StartSessionButton
            input={{ kind: "practice" }}
            label="Practise speaking"
            available={classroomAvailable}
          />
        }
      />
    );
  }
  const by = (statuses: RuleWeakness["status"][]) =>
    data.weaknesses.filter((weakness) => statuses.includes(weakness.status));
  return (
    <div className="space-y-10">
      <p className="text-sm text-muted-foreground">
        {data.totalMistakes} {data.totalMistakes === 1 ? "mistake" : "mistakes"} in the last{" "}
        {MISTAKE_HISTORY_DAYS} days, across {data.weaknesses.length} grammar{" "}
        {data.weaknesses.length === 1 ? "point" : "points"}.
      </p>
      <Group
        id="work-on"
        title="Work on these"
        description="Seen in the last two weeks — start with the ones that keep coming back."
        items={by(["recurring", "new", "occasional"])}
        data={data}
        classroomAvailable={classroomAvailable}
      />
      <Group
        id="improving"
        title="Getting better"
        description="Fewer than in the two weeks before. Keep it up."
        items={by(["improving"])}
        data={data}
        classroomAvailable={classroomAvailable}
      />
      <Group
        id="not-recent"
        title="Not seen recently"
        description="No mistake on these in the last two weeks."
        items={by(["not_recent"])}
        data={data}
        classroomAvailable={classroomAvailable}
      />
    </div>
  );
}

function MistakesSkeleton() {
  return (
    <div
      className="grid gap-4 lg:grid-cols-2"
      role="status"
      aria-busy="true"
      aria-label="Loading mistakes"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-56 rounded-2xl" />
      ))}
    </div>
  );
}

export default function MistakesPage() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-3">
          <h1 className="font-display text-display-lg">Review your mistakes</h1>
          <p className="max-w-2xl text-muted-foreground">
            Your mistakes from lesson reports, grouped by grammar point, with targeted practice for
            each.
          </p>
          <Alert>
            <Info aria-hidden />
            <AlertDescription>
              Only words the speech recognition heard clearly are counted — anything it was unsure
              about is never shown as a mistake. Exams are not corrected.
            </AlertDescription>
          </Alert>
        </header>
        <Suspense fallback={<MistakesSkeleton />}>
          <MistakesContent />
        </Suspense>
      </div>
    </div>
  );
}
