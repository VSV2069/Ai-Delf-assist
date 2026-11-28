import { Flame, Target, TrendingDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import { SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

/** Illustrative example data — labelled as such wherever it is shown. */
const WEEKLY_MINUTES = [
  { week: "W1", minutes: 34 },
  { week: "W2", minutes: 52 },
  { week: "W3", minutes: 41 },
  { week: "W4", minutes: 68 },
  { week: "W5", minutes: 75 },
  { week: "W6", minutes: 63 },
  { week: "W7", minutes: 88 },
  { week: "W8", minutes: 96 },
] as const;

const WEAKNESSES = [
  { rule: "Passé composé — être or avoir", before: 9, now: 3 },
  { rule: "Imparfait vs passé composé", before: 7, now: 5 },
  { rule: "Accord des adjectifs", before: 6, now: 2 },
] as const;

const POINTS = [
  {
    title: "Speaking time that adds up",
    body: "Every minute you speak is logged, so you can see the habit forming week after week.",
  },
  {
    title: "Mistakes that stop repeating",
    body: "Recurring errors are grouped by grammar rule. Your teacher weaves them into the next conversations until they fade.",
  },
  {
    title: "A clear next step",
    body: "Your dashboard always recommends the lesson or simulation that moves you closest to your target level.",
  },
] as const;

export function ProgressPreview() {
  return (
    <section
      id={SECTION_IDS.progress}
      aria-labelledby="progress-title"
      className="scroll-mt-20 py-24 sm:py-28"
    >
      <div className="container-page grid gap-14 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <div className="space-y-10">
          <Reveal>
            <SectionHeading
              id="progress-title"
              align="left"
              eyebrow="Progress tracking"
              title="See your French get better."
              description="Your dashboard turns every session into something you can measure — and act on."
            />
          </Reveal>
          <ul className="space-y-6">
            {POINTS.map((point, index) => (
              <Reveal key={point.title} as="li" delay={index * 0.08}>
                <h3 className="font-semibold tracking-tight">{point.title}</h3>
                <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{point.body}</p>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal>
          <figure className="rounded-3xl border bg-card p-5 shadow-floating sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">Your progress</p>
              <Badge variant="outline">Example data</Badge>
            </div>

            <dl className="mt-5 grid grid-cols-3 gap-3">
              <StatTile icon={Flame} label="Streak" value="12 days" />
              <StatTile icon={Target} label="Level" value="B1 → B2" />
              <StatTile icon={TrendingDown} label="Repeat errors" value="−58%" />
            </dl>

            <WeeklyMinutesChart />

            <div className="mt-6 space-y-3">
              <p className="text-sm font-semibold">Weakness tracker</p>
              <ul className="space-y-3">
                {WEAKNESSES.map((item) => (
                  <li key={item.rule} className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span lang="fr" className="text-pretty">
                        {item.rule}
                      </span>
                      <span className="tabular shrink-0 font-mono text-xs text-muted-foreground">
                        {item.before} → {item.now} / session
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${(item.now / 10) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <figcaption className="sr-only">
              Illustrative example of the progress dashboard with sample data.
            </figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Flame;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-surface-sunken p-3 sm:p-4">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" /> {label}
      </dt>
      <dd className="tabular mt-1 text-base font-semibold tracking-tight sm:text-lg">{value}</dd>
    </div>
  );
}

/** Single-series bar chart: one hue, rounded data-ends, recessive grid, hover values. */
function WeeklyMinutesChart() {
  const max = 100;
  const gridLines = [0, 50, 100];

  return (
    <div className="mt-6">
      <p className="text-sm font-semibold">Speaking minutes per week</p>
      <div className="relative mt-4 h-40">
        {gridLines.map((value) => (
          <div
            key={value}
            className="absolute inset-x-0 flex items-center gap-2"
            style={{ bottom: `${(value / max) * 100}%` }}
            aria-hidden="true"
          >
            <span className="tabular w-6 text-right font-mono text-[0.65rem] text-muted-foreground">
              {value}
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>
        ))}
        <div
          className="absolute inset-y-0 right-0 left-8 flex items-end gap-[2px]"
          aria-hidden="true"
        >
          {WEEKLY_MINUTES.map((point) => (
            <div
              key={point.week}
              className="group relative flex h-full flex-1 items-end justify-center"
            >
              <div
                className="w-full max-w-7 rounded-t-[4px] bg-brand transition-opacity group-hover:opacity-80"
                style={{ height: `${(point.minutes / max) * 100}%` }}
              />
              <span className="pointer-events-none absolute -top-1 -translate-y-full rounded-md bg-primary px-1.5 py-0.5 font-mono text-[0.65rem] whitespace-nowrap text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {point.minutes} min
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 ml-8 flex gap-[2px]" aria-hidden="true">
        {WEEKLY_MINUTES.map((point) => (
          <span
            key={point.week}
            className="flex-1 text-center font-mono text-[0.65rem] text-muted-foreground"
          >
            {point.week}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Speaking minutes per week (example data)</caption>
        <thead>
          <tr>
            <th scope="col">Week</th>
            <th scope="col">Minutes</th>
          </tr>
        </thead>
        <tbody>
          {WEEKLY_MINUTES.map((point) => (
            <tr key={point.week}>
              <th scope="row">{point.week}</th>
              <td>{point.minutes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
