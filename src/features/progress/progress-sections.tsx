import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { TrendChart, type ChartPoint } from "@/components/charts/trend-chart";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FEEDBACK_DIMENSIONS, type Band } from "@/ai/evaluation/learning-feedback";
import type { WeekBucket } from "@/domain/progress";
import { formatDuration, formatSessionDate } from "@/lib/utils/format";
import type { ProgressData } from "@/server/progress";

const DIMENSION_LABELS = {
  fluency: "Fluency",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  coherence: "Coherence",
  interaction: "Interaction",
} as const;

const BAND_SHORT: Record<
  Band,
  { label: string; variant: "success" | "brand" | "warning" | "outline" }
> = {
  above_level: { label: "Above", variant: "success" },
  at_level: { label: "At level", variant: "brand" },
  below_level: { label: "Below", variant: "warning" },
  insufficient_evidence: { label: "—", variant: "outline" },
};

export function weekPoints(buckets: readonly WeekBucket[]): ChartPoint[] {
  return buckets.map((bucket) => ({
    key: bucket.weekStart,
    label: formatSessionDate(`${bucket.weekStart}T00:00:00Z`),
    value: bucket.value,
  }));
}

function StatTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="tabular mt-1 text-2xl font-semibold">{value}</dd>
      {detail ? <dd className="mt-1 text-xs text-muted-foreground">{detail}</dd> : null}
    </div>
  );
}

function MistakeDelta({ recent, previous }: { recent: number; previous: number }) {
  if (recent === previous) {
    return (
      <span className="inline-flex items-center gap-1">
        <Minus className="size-3.5" aria-hidden /> Same as the 2 weeks before
      </span>
    );
  }
  const fewer = recent < previous;
  const Icon = fewer ? ArrowDownRight : ArrowUpRight;
  const difference = Math.abs(recent - previous);
  return (
    <span className="inline-flex items-center gap-1">
      <Icon className={fewer ? "size-3.5 text-success" : "size-3.5 text-warning"} aria-hidden />
      {difference} {fewer ? "fewer" : "more"} than the 2 weeks before
    </span>
  );
}

export function SummaryTiles({ data }: { data: ProgressData }) {
  const { summary } = data;
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatTile label="Sessions (last 4 months)" value={String(summary.sessions)} />
      <StatTile
        label="You spoke"
        value={formatDuration(summary.totalSpeakingMinutes * 60)}
        detail="Measured on your device"
      />
      <StatTile
        label="Speaking pace"
        value={summary.recentWordsPerMinute === null ? "—" : `${summary.recentWordsPerMinute} wpm`}
        detail="Average of your last 5 sessions"
      />
      <StatTile
        label="Mistakes, last 2 weeks"
        value={String(summary.mistakesLast14Days)}
        detail={
          <MistakeDelta
            recent={summary.mistakesLast14Days}
            previous={summary.mistakesPrevious14Days}
          />
        }
      />
    </dl>
  );
}

export function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function SessionCharts({ data }: { data: ProgressData }) {
  const label = (date: string) => formatSessionDate(date);
  const series = (pick: (point: ProgressData["trends"][number]) => number | null) =>
    data.trends.map((point) => ({
      key: point.sessionId,
      label: label(point.date),
      value: pick(point),
    }));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard
        title="Speaking pace"
        description="Words per minute while you speak, per session. Natural conversation is often 100–150."
      >
        <TrendChart
          kind="line"
          title="Speaking pace"
          unit="wpm"
          points={series((p) => p.wordsPerMinute)}
        />
      </ChartCard>
      <ChartCard
        title="Time to answer"
        description="Seconds between the teacher’s question and your answer, on average."
      >
        <TrendChart
          kind="line"
          title="Time to answer"
          unit="s"
          decimals={1}
          points={series((p) => p.responseSeconds)}
        />
      </ChartCard>
      <ChartCard
        title="Your share of the conversation"
        description="How much of the speaking time was yours. Aim for 60 % or more."
      >
        <TrendChart
          kind="line"
          title="Your share of speaking time"
          unit="%"
          yMax={100}
          reference={{ value: 60, label: "Aim: 60 %" }}
          points={series((p) => p.speakingShare)}
        />
      </ChartCard>
    </div>
  );
}

export function SkillsTable({ data }: { data: ProgressData }) {
  return (
    <div
      className="overflow-x-auto"
      role="region"
      aria-label="Skills over your last reports"
      tabIndex={0}
    >
      <table className="w-full min-w-[32rem] text-left text-sm">
        <caption className="sr-only">Skills compared with your level, in your last reports</caption>
        <thead>
          <tr className="border-b text-muted-foreground">
            <th scope="col" className="py-2 pr-3 font-medium">
              Skill
            </th>
            {data.skills.map((snapshot) => (
              <th
                key={snapshot.sessionId}
                scope="col"
                className="px-1 py-2 text-center font-medium"
              >
                {formatSessionDate(snapshot.date)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {FEEDBACK_DIMENSIONS.map((key) => (
            <tr key={key} className="border-b last:border-0">
              <th scope="row" className="py-2 pr-3 font-medium">
                {DIMENSION_LABELS[key]}
              </th>
              {data.skills.map((snapshot) => {
                const band = BAND_SHORT[snapshot.bands[key]];
                return (
                  <td key={snapshot.sessionId} className="px-1 py-2 text-center">
                    {snapshot.bands[key] === "insufficient_evidence" ? (
                      <span className="text-muted-foreground">
                        —<span className="sr-only">Not enough to judge</span>
                      </span>
                    ) : (
                      <Badge variant={band.variant}>{band.label}</Badge>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
