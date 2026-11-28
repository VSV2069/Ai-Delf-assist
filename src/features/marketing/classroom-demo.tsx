"use client";

import {
  BookA,
  Captions,
  CaptionsOff,
  CircleCheck,
  Hourglass,
  Pause,
  Play,
  RotateCcw,
  SpellCheck,
} from "lucide-react";
import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils/cn";

import {
  DEMO_LEVEL,
  DEMO_MODE_LABEL,
  DEMO_SCRIPT,
  type DemoInsight,
  type DemoStep,
  insightsUpTo,
  metricsAt,
} from "./demo-script";

const START_DELAY_MS = 700;

interface ClassroomDemoProps {
  script?: readonly DemoStep[];
}

export function ClassroomDemo({ script = DEMO_SCRIPT }: ClassroomDemoProps) {
  const reduceMotion = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const transcriptRef = useRef<HTMLOListElement>(null);
  const inView = useInView(rootRef, { amount: 0.35, once: true });

  const [visibleCount, setVisibleCount] = useState(0);
  /** null until the visitor touches a control; until then the demo autoplays in view. */
  const [userPaused, setUserPaused] = useState<boolean | null>(null);
  const [subtitles, setSubtitles] = useState(true);

  const finished = visibleCount >= script.length;
  const untouched = userPaused === null;
  // Reduced motion: show the whole conversation at once, no autoplay.
  const showAll = reduceMotion && untouched;
  const wantsPlay = untouched ? inView && !reduceMotion : !userPaused;
  const playing = wantsPlay && !finished;
  const shownCount = showAll ? script.length : visibleCount;
  const current = script[shownCount - 1];

  // Advance the script while playing (state changes happen in the timer callback).
  useEffect(() => {
    if (!playing) return;
    const delay = visibleCount === 0 ? START_DELAY_MS : (script[visibleCount - 1]?.holdMs ?? 2000);
    const timer = window.setTimeout(() => setVisibleCount((count) => count + 1), delay);
    return () => window.clearTimeout(timer);
  }, [playing, visibleCount, script]);

  // Keep the newest line visible inside the transcript (never scrolls the page).
  useEffect(() => {
    const list = transcriptRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [shownCount]);

  const replay = () => {
    setVisibleCount(0);
    setUserPaused(false);
  };

  const togglePlay = () => {
    if (finished || showAll) {
      replay();
      return;
    }
    setUserPaused(playing);
  };

  const teacherSpeaking = playing && current?.speaker === "teacher";
  const studentSpeaking = playing && current?.speaker === "student";
  const status = teacherSpeaking
    ? "Camille is speaking"
    : studentSpeaking
      ? "Listening to you"
      : current?.speaker === "system" && playing
        ? "Waiting patiently"
        : shownCount === script.length
          ? "Demo finished"
          : playing
            ? "Listening"
            : "Paused";

  const insights = insightsUpTo(shownCount, script);
  const metrics = metricsAt(shownCount, script);
  const transcript = script.slice(0, shownCount).filter((step) => step.speaker !== "system");
  const caption = current && current.speaker !== "system" ? current.text : null;

  return (
    <div
      ref={rootRef}
      className="overflow-hidden rounded-3xl border bg-card shadow-floating"
      data-testid="classroom-demo"
    >
      <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="warning">Scripted demo</Badge>
          <p className="text-xs text-muted-foreground">
            A pre-written example — not a live AI session.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={togglePlay}
            aria-label={playing ? "Pause demo" : finished || showAll ? "Replay demo" : "Play demo"}
          >
            {playing ? <Pause /> : <Play />}
            <span className="hidden sm:inline">{playing ? "Pause" : "Play"}</span>
          </Button>
          <Button size="sm" variant="ghost" onClick={replay} aria-label="Restart demo">
            <RotateCcw />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={subtitles}
            aria-label={subtitles ? "Hide subtitles" : "Show subtitles"}
            onClick={() => setSubtitles((value) => !value)}
          >
            {subtitles ? <Captions /> : <CaptionsOff />}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.3fr_1fr]">
        {/* Stage */}
        <div className="dark relative flex min-h-[22rem] flex-col justify-between bg-background p-5 text-foreground sm:min-h-[26rem] sm:p-6">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_40%,oklch(0.3_0.08_280/0.5)_0%,transparent_70%)]" />
          <div className="relative flex items-center justify-between">
            <Badge variant="secondary">
              {DEMO_LEVEL} · {DEMO_MODE_LABEL}
            </Badge>
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className={cn(
                  "size-2 rounded-full",
                  teacherSpeaking
                    ? "bg-brand"
                    : studentSpeaking
                      ? "bg-success"
                      : "bg-muted-foreground/50",
                )}
                aria-hidden="true"
              />
              <span data-testid="demo-status">{status}</span>
            </span>
          </div>

          <div className="relative flex justify-center py-6">
            <TeacherPortrait speaking={teacherSpeaking} />
          </div>

          <div className="relative space-y-4">
            {subtitles && caption ? (
              <p
                className="mx-auto max-w-md rounded-xl bg-black/45 px-4 py-2.5 text-center text-sm leading-relaxed text-white backdrop-blur-sm"
                data-testid="demo-caption"
              >
                {caption}
              </p>
            ) : null}
            <div className="rounded-xl bg-black/30 px-3 py-2 backdrop-blur-sm sm:w-fit">
              <p className="text-sm font-medium">Camille</p>
              <p className="text-xs text-muted-foreground">Illustrated teacher · demo</p>
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div className="flex min-h-0 flex-col border-t lg:border-t-0 lg:border-l">
          <section aria-label="Transcript" className="border-b">
            <h3 className="px-5 pt-4 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Live transcript
            </h3>
            <ol
              ref={transcriptRef}
              className="h-56 space-y-3 overflow-y-auto px-5 py-4 sm:h-60"
              data-testid="demo-transcript"
            >
              {transcript.length === 0 ? (
                <li className="text-sm text-muted-foreground">
                  The conversation will appear here…
                </li>
              ) : (
                transcript.map((step) => (
                  <li
                    key={step.id}
                    className={cn(
                      "flex animate-in flex-col gap-1 duration-300 fade-in-0 slide-in-from-bottom-1",
                      step.speaker === "student" ? "items-end" : "items-start",
                    )}
                  >
                    <span className="text-[0.7rem] font-medium text-muted-foreground">
                      {step.speaker === "teacher" ? "Camille" : "You"}
                    </span>
                    <p
                      className={cn(
                        "max-w-[90%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                        step.speaker === "teacher"
                          ? "rounded-tl-sm bg-muted"
                          : "rounded-tr-sm bg-primary text-primary-foreground",
                      )}
                    >
                      {step.text}
                    </p>
                  </li>
                ))
              )}
            </ol>
          </section>

          <section aria-label="Learning assistant" className="flex-1 space-y-3 px-5 py-4">
            <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Learning assistant
            </h3>
            <dl className="grid grid-cols-3 gap-2" data-testid="demo-metrics">
              <Metric label="Speaking" value={`${metrics.speakingSeconds}s`} />
              <Metric label="Words/min" value={metrics.wordsPerMinute?.toString() ?? "—"} />
              <Metric label="Long pauses" value={metrics.longPauses.toString()} />
            </dl>
            <ul className="space-y-2" data-testid="demo-insights">
              {insights.length === 0 ? (
                <li className="text-sm text-muted-foreground">
                  Corrections and suggestions appear as you speak.
                </li>
              ) : (
                insights
                  .slice(0, 3)
                  .map((insight) => (
                    <InsightRow key={`${insight.type}-${insight.label}`} insight={insight} />
                  ))
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-sunken px-3 py-2">
      <dt className="text-[0.7rem] text-muted-foreground">{label}</dt>
      <dd className="tabular font-mono text-sm font-medium">{value}</dd>
    </div>
  );
}

const INSIGHT_ICON = {
  correction: SpellCheck,
  vocabulary: BookA,
  pause: Hourglass,
  strength: CircleCheck,
} as const;

const INSIGHT_TONE = {
  correction: "text-destructive bg-destructive-soft",
  vocabulary: "text-brand bg-brand-soft",
  pause: "text-warning-foreground bg-warning-soft dark:text-warning",
  strength: "text-success bg-success-soft",
} as const;

function InsightRow({ insight }: { insight: DemoInsight }) {
  const Icon = INSIGHT_ICON[insight.type];
  return (
    <li className="flex animate-in gap-3 rounded-xl border bg-card p-3 duration-300 fade-in-0">
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-lg",
          INSIGHT_TONE[insight.type],
        )}
      >
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-semibold">{insight.label}</p>
        {insight.type === "correction" ? (
          <p className="text-sm">
            <span className="text-destructive line-through decoration-1">{insight.original}</span>
            <span className="mx-1.5 text-muted-foreground">→</span>
            <span className="font-medium text-success">{insight.corrected}</span>
          </p>
        ) : null}
        {insight.type === "vocabulary" ? (
          <p className="text-sm">
            <span className="text-muted-foreground">{insight.original}</span>
            <span className="mx-1.5 text-muted-foreground">→</span>
            <span className="font-medium text-brand">{insight.suggestion}</span>
          </p>
        ) : null}
        <p className="text-xs text-pretty text-muted-foreground">{insight.note}</p>
      </div>
    </li>
  );
}
