"use client";

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  EarOff,
  Gauge,
  Lightbulb,
  PenLine,
  Sparkles,
} from "lucide-react";
import { useMemo } from "react";

import { usedExpressions, type Expression } from "@/ai/analysis/expressions";
import type { PauseMetrics } from "@/ai/analysis/pause-monitor";
import { computeSpeechMetrics } from "@/ai/analysis/speech-metrics";
import { ruleLabel } from "@/ai/evaluation/learning-feedback";
import type { TranscriptTurn } from "@/lib/realtime/transcript";
import { formatShortDuration } from "@/lib/utils/format";

import { PronunciationSection, type PronunciationControl } from "./pronunciation-section";
import type { LiveNotesState } from "./use-live-notes";

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Gauge;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-brand" aria-hidden /> {title}
      </h3>
      {children}
    </section>
  );
}

function LiveNotesSection({ live }: { live: LiveNotesState }) {
  return (
    <Section icon={PenLine} title="Live notes">
      {live.unavailable ? (
        <p className="text-sm text-muted-foreground">{live.unavailable}</p>
      ) : live.notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {live.checked > 0
            ? `Nothing to correct in the ${live.checked} ${live.checked === 1 ? "sentence" : "sentences"} checked so far.`
            : "After each sentence, notes on clear mistakes appear here."}
        </p>
      ) : (
        <ul className="space-y-3" aria-label="Live notes, newest first">
          {live.notes.map((note) => (
            <li key={`${note.turnId}:${note.original}`} className="space-y-1 text-sm">
              <p className="flex flex-wrap items-center gap-1.5" lang="fr">
                <span className="text-muted-foreground line-through decoration-destructive/60">
                  {note.original}
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" aria-label="becomes" />
                <span className="font-medium">{note.corrected}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {note.explanation} · {ruleLabel(note.ruleKey)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Only words heard clearly are checked; notes aren’t saved. Your report after the lesson keeps
        the mistakes that matter.
        {live.unverified > 0
          ? ` ${live.unverified} ${live.unverified === 1 ? "sentence wasn’t" : "sentences weren’t"} checked: the speech recognition gave no confidence for ${live.unverified === 1 ? "it" : "them"}.`
          : ""}
      </p>
    </Section>
  );
}

/**
 * Live learning assistant: what can be measured honestly during the lesson,
 * and live notes on clearly heard mistakes (lessons only, not stored).
 */
export function AssistantPanel({
  turns,
  pauses,
  expressions,
  live = null,
  pronunciation = null,
}: {
  turns: readonly TranscriptTurn[];
  pauses: PauseMetrics;
  expressions: readonly Expression[];
  live?: LiveNotesState | null;
  /** Lessons only (never exams). */
  pronunciation?: PronunciationControl | null;
}) {
  const learnerFinal = turns.filter((turn) => turn.role === "learner" && turn.status === "final");
  const metrics = useMemo(
    () =>
      computeSpeechMetrics(
        turns.map((turn) => ({
          role: turn.role,
          text: turn.text,
          final: turn.status === "final",
          audioStartMs: turn.audioStartMs,
          audioEndMs: turn.audioEndMs,
        })),
        pauses,
      ),
    [turns, pauses],
  );
  const used = useMemo(
    () =>
      usedExpressions(
        expressions,
        learnerFinal.map((turn) => turn.text),
      ),
    [expressions, learnerFinal],
  );
  const unclear = learnerFinal.flatMap((turn) =>
    (turn.confidence?.lowConfidenceSpans ?? []).map((span) => span.text),
  );
  const total = metrics.studentSpeakingMs + metrics.teacherSpeakingMs;
  const share = total > 0 ? Math.round((metrics.studentSpeakingMs / total) * 100) : null;

  return (
    <div className="space-y-7">
      {live ? <LiveNotesSection live={live} /> : null}
      {pronunciation ? <PronunciationSection control={pronunciation} turns={turns} /> : null}
      <Section icon={Gauge} title="Your speaking (live)">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-muted-foreground">You spoke</dt>
            <dd className="tabular font-semibold">
              {formatShortDuration(metrics.studentSpeakingMs / 1000)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Your share</dt>
            <dd className="tabular font-semibold">{share === null ? "—" : `${share} %`}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Words</dt>
            <dd className="tabular font-semibold">{metrics.wordsSpoken}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Answers</dt>
            <dd className="tabular font-semibold">{metrics.studentTurns}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Time to answer</dt>
            <dd className="tabular font-semibold">
              {metrics.avgResponseLatencyMs === null
                ? "—"
                : `${(metrics.avgResponseLatencyMs / 1000).toFixed(1)} s`}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Long pauses</dt>
            <dd className="tabular font-semibold">{metrics.longPauseCount}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          Aim to speak more than your teacher — around 60 % or more.
        </p>
      </Section>

      <Section icon={Sparkles} title="Expressions to try">
        {expressions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Topic lessons suggest expressions to use. In free practice, just keep talking!
          </p>
        ) : (
          <ul className="space-y-2 text-sm">
            {expressions.map((expression) => {
              const done = used.has(expression.fr);
              return (
                <li key={expression.fr} className="flex gap-2">
                  {done ? (
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                  ) : (
                    <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  )}
                  <span>
                    <span lang="fr" className={done ? "font-medium" : undefined}>
                      {expression.fr}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {expression.en}
                      <span className="sr-only">{done ? " — used" : " — not used yet"}</span>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <Section icon={EarOff} title="Not heard clearly">
        {unclear.length === 0 ? (
          <p className="text-sm text-muted-foreground">Everything was heard clearly so far.</p>
        ) : (
          <>
            <ul className="flex flex-wrap gap-2" lang="fr">
              {unclear.map((text, index) => (
                <li
                  key={`${text}-${index}`}
                  className="rounded-md border border-dashed px-2 py-0.5 text-sm"
                >
                  {text}
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              These words may have been misheard. They are never counted as mistakes.
            </p>
          </>
        )}
      </Section>

      <Section icon={Lightbulb} title="Corrections">
        <p className="text-sm text-muted-foreground">
          Your teacher corrects you in the conversation. A checked list of corrections is in your
          report after the lesson; live correction cards arrive in a later update.
        </p>
      </Section>
    </div>
  );
}
