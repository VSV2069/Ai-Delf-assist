import { ArrowRight, Mic, PlayCircle, Timer } from "lucide-react";
import Link from "next/link";

import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { AUTH_ROUTES, SECTION_IDS } from "./content";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden border-b bg-[radial-gradient(70%_60%_at_85%_0%,var(--brand-soft)_0%,transparent_70%)]"
    >
      <div className="container-page grid items-center gap-14 pt-12 pb-20 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-20 lg:pb-28">
        <div className="space-y-8">
          <Badge variant="brand" className="px-3 py-1">
            DELF &amp; DALF · A1 to C2 · in your browser
          </Badge>
          <div className="space-y-6">
            <h1 id="hero-title" className="font-display text-display-2xl text-balance">
              Meet Your Personal AI French&nbsp;Teacher.
            </h1>
            <p className="max-w-xl text-lg text-pretty text-muted-foreground sm:text-xl">
              Practice French naturally, improve your speaking skills and prepare for DELF and DALF
              examinations with an intelligent virtual teacher available anytime.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="xl">
              <Link href={AUTH_ROUTES.signUp}>
                Start Learning <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="xl" variant="outline">
              <Link href={`#${SECTION_IDS.classroom}`}>
                <PlayCircle /> Explore AI Classroom
              </Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Mic className="size-4 text-brand" aria-hidden="true" /> Real voice conversations
            </li>
            <li className="flex items-center gap-2">
              <Timer className="size-4 text-brand" aria-hidden="true" /> Timed exam simulations
            </li>
          </ul>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

/** Static product illustration. Captioned as a preview, never as a live session. */
function HeroVisual() {
  return (
    <figure className="mx-auto w-full max-w-xl lg:max-w-none">
      <div className="relative">
        <div className="dark relative aspect-[4/3.4] overflow-hidden rounded-3xl bg-background text-foreground shadow-floating ring-1 ring-black/5">
          <div className="absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_35%,oklch(0.3_0.08_280/0.55)_0%,transparent_70%)]" />
          <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="gap-1.5">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                B1 · Friendly teacher
              </Badge>
              <span className="tabular font-mono text-xs text-muted-foreground">08:42</span>
            </div>

            <div className="flex flex-col items-center gap-5">
              <TeacherPortrait speaking />
              <VoiceBars />
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="rounded-xl bg-black/30 px-3 py-2 backdrop-blur-sm">
                <p className="text-sm font-medium">Camille</p>
                <p className="text-xs text-muted-foreground">Professeure de français</p>
              </div>
              <div className="flex h-16 w-24 items-center justify-center rounded-xl border border-white/10 bg-card sm:h-20 sm:w-28">
                <span className="text-xs text-muted-foreground">Vous</span>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute -top-5 -right-4 hidden max-w-[15rem] rounded-2xl border bg-card p-3.5 shadow-elevated sm:block">
          <p className="text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">
            Camille
          </p>
          <p className="mt-1 text-sm leading-snug">
            « Qu’avez-vous fait le week-end dernier&nbsp;? »
          </p>
        </div>

        <div className="absolute right-3 -bottom-16 max-w-[12.5rem] rounded-2xl border bg-card p-3 shadow-elevated sm:-right-6 sm:bottom-28 sm:max-w-[16.5rem] sm:p-3.5">
          <p className="text-[0.7rem] font-medium tracking-wide text-brand uppercase">
            Correction · passé composé
          </p>
          <p className="mt-1.5 text-sm">
            <span className="text-destructive line-through decoration-1">j’ai allé</span>
            <span className="mx-1.5 text-muted-foreground">→</span>
            <span className="font-medium text-success">je suis allé(e)</span>
          </p>
        </div>
      </div>

      <figcaption className="mt-20 text-center text-xs text-muted-foreground sm:mt-4 sm:text-right">
        Product preview — illustrative example
      </figcaption>
    </figure>
  );
}

function VoiceBars() {
  const heights = [40, 70, 55, 90, 65, 100, 50, 80, 45, 60];
  return (
    <div className="flex h-8 items-center gap-1" aria-hidden="true">
      {heights.map((height, index) => (
        <span
          key={index}
          className="w-1 origin-center animate-pulse rounded-full bg-brand/80"
          style={{ height: `${height}%`, animationDelay: `${index * 90}ms` }}
        />
      ))}
    </div>
  );
}
