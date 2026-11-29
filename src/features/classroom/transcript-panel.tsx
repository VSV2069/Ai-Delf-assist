"use client";

import { useEffect, useRef } from "react";

import type { LowConfidenceSpan } from "@/lib/realtime/logprobs";
import type { TranscriptTurn } from "@/lib/realtime/transcript";
import { cn } from "@/lib/utils/cn";

interface Segment {
  text: string;
  uncertain: boolean;
}

/** Splits text into plain and "not heard clearly" segments. */
export function segmentByConfidence(text: string, spans: readonly LowConfidenceSpan[]): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  for (const span of [...spans].sort((a, b) => a.start - b.start)) {
    const start = Math.max(cursor, Math.min(span.start, text.length));
    const end = Math.min(Math.max(span.end, start), text.length);
    if (start > cursor) segments.push({ text: text.slice(cursor, start), uncertain: false });
    if (end > start) segments.push({ text: text.slice(start, end), uncertain: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), uncertain: false });
  return segments;
}

function TurnText({ turn }: { turn: TranscriptTurn }) {
  const spans = turn.role === "learner" ? (turn.confidence?.lowConfidenceSpans ?? []) : [];
  return (
    <p lang="fr" className="leading-relaxed">
      {segmentByConfidence(turn.text, spans).map((segment, index) =>
        segment.uncertain ? (
          <span
            key={index}
            title="Not heard clearly — never counted as a mistake"
            className="underline decoration-current/70 decoration-dotted decoration-2 underline-offset-4"
          >
            {segment.text}
            <span className="sr-only"> (not heard clearly)</span>
          </span>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </p>
  );
}

interface TranscriptPanelProps {
  turns: readonly TranscriptTurn[];
  teacherName: string;
  className?: string;
}

/**
 * Finished turns live in a polite `log` region (announced once); turns still
 * streaming are shown below it without being announced on every delta.
 */
export function TranscriptPanel({ turns, teacherName, className }: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const finished = turns.filter(
    (turn) => turn.status === "final" || turn.status === "interrupted" || turn.status === "failed",
  );
  const streaming = turns.filter(
    (turn) => (turn.status === "speaking" || turn.status === "transcribing") && turn.text,
  );
  const lastText = turns.at(-1)?.text ?? "";

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [turns.length, lastText]);

  const speakerLabel = (turn: TranscriptTurn) => (turn.role === "teacher" ? teacherName : "You");

  return (
    <div ref={scrollRef} className={cn("overflow-y-auto overscroll-contain", className)}>
      {turns.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          The conversation will appear here.
        </p>
      ) : null}
      <div role="log" aria-label="Lesson transcript" aria-relevant="additions">
        <ol className="space-y-4">
          {finished.map((turn) => (
            <li
              key={turn.id}
              className={cn(
                "max-w-[85%] space-y-1 rounded-2xl px-4 py-3 text-sm",
                turn.role === "teacher"
                  ? "bg-muted text-foreground"
                  : "ml-auto bg-primary text-primary-foreground",
              )}
            >
              <p
                className={cn(
                  "text-xs font-medium",
                  turn.role === "teacher" ? "text-muted-foreground" : "text-primary-foreground/75",
                )}
              >
                {speakerLabel(turn)}
                {turn.status === "interrupted" ? " · interrupted" : null}
              </p>
              {turn.status === "failed" ? (
                <p className="italic opacity-80">Couldn’t transcribe this turn.</p>
              ) : (
                <TurnText turn={turn} />
              )}
            </li>
          ))}
        </ol>
      </div>
      {streaming.map((turn) => (
        <div
          key={turn.id}
          className={cn(
            "mt-4 max-w-[85%] space-y-1 rounded-2xl border border-dashed px-4 py-3 text-sm",
            turn.role === "learner" && "ml-auto",
          )}
        >
          <p className="text-xs font-medium text-muted-foreground">
            {speakerLabel(turn)} · {turn.role === "teacher" ? "speaking" : "transcribing"}…
          </p>
          <p lang="fr" className="leading-relaxed text-muted-foreground">
            {turn.text}
          </p>
        </div>
      ))}
    </div>
  );
}
