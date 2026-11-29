"use client";

import { AudioLines } from "lucide-react";
import { useMemo } from "react";

import {
  MIN_TURNS_FOR_PRONUNCIATION,
  PRONUNCIATION_FOCUS_LABELS,
  validatePronunciation,
} from "@/ai/analysis/pronunciation";
import { Button } from "@/components/ui/button";
import type { OutOfBandState } from "@/lib/realtime/session-controller";
import type { TranscriptTurn } from "@/lib/realtime/transcript";

export interface PronunciationControl {
  state: OutOfBandState | undefined;
  /** False while the teacher is replying (the request would compete with it). */
  canRequest: boolean;
  request: () => void;
}

/**
 * Pronunciation impressions from the realtime model, which hears the
 * learner's audio. Labelled as the teacher's impression — never a measured
 * score — and not stored.
 */
export function PronunciationSection({
  control,
  turns,
}: {
  control: PronunciationControl;
  turns: readonly TranscriptTurn[];
}) {
  const learnerTurns = turns.filter((turn) => turn.role === "learner" && turn.status === "final");
  const impression = useMemo(
    () =>
      control.state?.status === "done"
        ? validatePronunciation(
            control.state.text,
            learnerTurns.map((turn) => ({ role: "learner" as const, text: turn.text })),
          )
        : null,
    [control.state, learnerTurns],
  );
  const enough = learnerTurns.length >= MIN_TURNS_FOR_PRONUNCIATION;
  const pending = control.state?.status === "pending";

  return (
    <section className="space-y-3" aria-labelledby="pronunciation-title">
      <h3 id="pronunciation-title" className="flex items-center gap-2 text-sm font-semibold">
        <AudioLines className="size-4 text-brand" aria-hidden /> Pronunciation
      </h3>
      {control.state?.status === "done" && impression ? (
        <div className="space-y-2" role="status">
          {impression.observations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing specific to work on from what the teacher heard.
            </p>
          ) : (
            <ul className="space-y-2" aria-label="Pronunciation impressions">
              {impression.observations.map((item) => (
                <li key={item.word} className="text-sm">
                  <span className="font-medium" lang="fr">
                    {item.word}
                  </span>{" "}
                  <span className="text-xs text-muted-foreground">
                    · {PRONUNCIATION_FOCUS_LABELS[item.focus]}
                  </span>
                  <span className="block text-muted-foreground">{item.tip}</span>
                </li>
              ))}
            </ul>
          )}
          {impression.overall ? <p className="text-sm">{impression.overall}</p> : null}
        </div>
      ) : control.state?.status === "failed" ||
        (control.state?.status === "done" && !impression) ? (
        <p className="text-sm text-muted-foreground" role="status">
          The teacher couldn’t give pronunciation feedback this time. Try again in a moment.
        </p>
      ) : null}
      <Button
        variant="outline"
        size="sm"
        onClick={control.request}
        disabled={!enough || !control.canRequest || pending}
        loading={pending}
      >
        {pending ? "Listening back…" : "How is my pronunciation?"}
      </Button>
      <p className="text-xs text-muted-foreground">
        {enough
          ? "The teacher’s impression from listening to you — not a measured score, and not saved."
          : `Answer ${MIN_TURNS_FOR_PRONUNCIATION} questions first so there is something to listen to.`}
      </p>
    </section>
  );
}
