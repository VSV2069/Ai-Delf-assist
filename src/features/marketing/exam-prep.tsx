import { ArrowRight, Hourglass, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import type { CefrLevel } from "@/domain/cefr";

import { AUTH_ROUTES, SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

interface ExamSummary {
  level: CefrLevel;
  diploma: string;
  speaking: string;
  preparation: string;
  tasks: string[];
}

/**
 * Marketing summary of each speaking test. The authoritative, versioned exam
 * definitions used by the simulator live in src/exams (Day 12 of the roadmap).
 */
const EXAMS: ExamSummary[] = [
  {
    level: "A1",
    diploma: "DELF A1",
    speaking: "5–7 min",
    preparation: "10 min",
    tasks: ["Entretien dirigé", "Échange d’informations", "Dialogue simulé"],
  },
  {
    level: "A2",
    diploma: "DELF A2",
    speaking: "6–8 min",
    preparation: "10 min",
    tasks: ["Entretien dirigé", "Monologue suivi", "Exercice en interaction"],
  },
  {
    level: "B1",
    diploma: "DELF B1",
    speaking: "≈ 15 min",
    preparation: "10 min",
    tasks: ["Entretien dirigé", "Exercice en interaction", "Expression d’un point de vue"],
  },
  {
    level: "B2",
    diploma: "DELF B2",
    speaking: "≤ 20 min",
    preparation: "30 min",
    tasks: ["Monologue suivi — point de vue argumenté", "Exercice en interaction (débat)"],
  },
  {
    level: "C1",
    diploma: "DALF C1",
    speaking: "≈ 30 min",
    preparation: "1 h",
    tasks: ["Exposé à partir d’un dossier", "Entretien avec le jury"],
  },
  {
    level: "C2",
    diploma: "DALF C2",
    speaking: "≤ 30 min",
    preparation: "1 h",
    tasks: ["Compte rendu d’un document audio", "Développement personnel", "Débat avec le jury"],
  },
];

export function ExamPrep() {
  return (
    <section
      id={SECTION_IDS.exams}
      aria-labelledby="exams-title"
      className="scroll-mt-20 py-24 sm:py-28"
    >
      <div className="container-page space-y-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-end">
          <Reveal>
            <SectionHeading
              id="exams-title"
              align="left"
              eyebrow="DELF & DALF preparation"
              title="Rehearse the speaking test until it feels familiar."
              description="Each level has its own simulation: the same tasks, the same timing and an examiner who stays neutral — no hints, no corrections until your report."
            />
          </Reveal>
          <Reveal>
            <ExamTimerPreview />
          </Reveal>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXAMS.map((exam, index) => (
            <Reveal key={exam.level} as="li" delay={(index % 3) * 0.06}>
              <article className="flex h-full flex-col rounded-2xl border bg-card p-6 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-2xl font-medium">{exam.diploma}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">Production orale</p>
                  </div>
                  <Badge variant="brand">{exam.level}</Badge>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-surface-sunken px-3 py-2">
                    <dt className="text-xs text-muted-foreground">Speaking</dt>
                    <dd className="tabular font-medium">{exam.speaking}</dd>
                  </div>
                  <div className="rounded-xl bg-surface-sunken px-3 py-2">
                    <dt className="text-xs text-muted-foreground">Preparation</dt>
                    <dd className="tabular font-medium">{exam.preparation}</dd>
                  </div>
                </dl>
                <ol className="mt-5 space-y-2 text-sm">
                  {exam.tasks.map((task, taskIndex) => (
                    <li key={task} className="flex gap-2.5">
                      <span className="font-mono text-xs leading-5 text-muted-foreground">
                        {taskIndex + 1}.
                      </span>
                      <span className="text-pretty" lang="fr">
                        {task}
                      </span>
                    </li>
                  ))}
                </ol>
              </article>
            </Reveal>
          ))}
        </ul>

        <Reveal>
          <div className="flex flex-col gap-5 rounded-2xl border border-warning/30 bg-warning-soft/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
              <p className="text-sm text-pretty">{siteConfig.examDisclaimer}</p>
            </div>
            <Button asChild variant="outline" className="shrink-0">
              <Link href={AUTH_ROUTES.signUp}>
                Start a simulation <ArrowRight />
              </Link>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ExamTimerPreview() {
  const stages = [
    { label: "Entretien dirigé", state: "done" },
    { label: "Exercice en interaction", state: "done" },
    { label: "Expression d’un point de vue", state: "current" },
  ] as const;

  return (
    <figure className="dark rounded-3xl bg-background p-6 text-foreground shadow-floating sm:p-7">
      <div className="flex items-center justify-between">
        <Badge variant="secondary">DELF B1 · Task 3 of 3</Badge>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Hourglass className="size-3.5" aria-hidden="true" /> Speaking time left
        </span>
      </div>
      <p className="tabular mt-5 font-mono text-5xl font-medium tracking-tight sm:text-6xl">
        04:36
      </p>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-[62%] rounded-full bg-brand" />
      </div>
      <ol className="mt-6 grid gap-2 sm:grid-cols-3" lang="fr">
        {stages.map((stage, index) => (
          <li
            key={stage.label}
            className={
              stage.state === "current"
                ? "rounded-xl border border-brand/50 bg-brand-soft px-3 py-2 text-xs text-brand-soft-foreground"
                : "rounded-xl bg-secondary px-3 py-2 text-xs text-muted-foreground"
            }
          >
            <span className="font-mono">{index + 1}</span> · {stage.label}
          </li>
        ))}
      </ol>
      <figcaption className="mt-5 text-xs text-muted-foreground">
        Exam timer preview — illustrative example
      </figcaption>
    </figure>
  );
}
