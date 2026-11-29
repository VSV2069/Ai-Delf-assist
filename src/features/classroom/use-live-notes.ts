"use client";

import { useEffect, useRef, useState } from "react";

import { shouldAnalyzeTurn, type LiveNote } from "@/ai/analysis/turn-analysis";
import type { TranscriptTurn } from "@/lib/realtime/transcript";

export interface LiveNoteEntry extends LiveNote {
  turnId: string;
}

export interface LiveNotesState {
  notes: LiveNoteEntry[];
  /** Turns analysed so far. */
  checked: number;
  /** Finished turns not analysed because recognition confidence is unknown. */
  unverified: number;
  /** Why live notes stopped (not configured, rate-limited…), if they did. */
  unavailable: string | null;
}

type Job = { turnId: string; text: string; spans: { start: number; end: number }[]; prev?: string };

function previousTeacherText(turns: readonly TranscriptTurn[], index: number): string | undefined {
  for (let i = index - 1; i >= 0; i--) {
    const turn = turns[i]!;
    if (turn.role === "teacher" && turn.text.trim()) return turn.text.slice(0, 1000);
    if (turn.role === "learner") return undefined;
  }
  return undefined;
}

/**
 * Sends each finished learner turn with known recognition confidence once
 * for live notes, one request at a time. Turns without confidence are counted,
 * never sent. Requests are aborted when the classroom unmounts (also when an
 * `<Activity>` hides the route).
 */
export function useLiveNotes(
  sessionId: string,
  turns: readonly TranscriptTurn[],
  enabled: boolean,
): LiveNotesState {
  const [notes, setNotes] = useState<LiveNoteEntry[]>([]);
  const [checked, setChecked] = useState(0);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const seen = useRef(new Set<string>());
  const queue = useRef<Job[]>([]);
  const running = useRef(false);
  /** False once unmounted (reset on every mount: development mounts effects twice). */
  const mounted = useRef(false);
  /** True after a configuration or budget error: no more requests this lesson. */
  const halted = useRef(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abort.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!enabled || halted.current) return;
    turns.forEach((turn, index) => {
      if (turn.role !== "learner" || turn.status !== "final" || seen.current.has(turn.id)) return;
      if (!turn.confidence || !shouldAnalyzeTurn(turn.text, true)) return;
      seen.current.add(turn.id);
      queue.current.push({
        turnId: turn.id,
        text: turn.text.slice(0, 2000),
        spans: turn.confidence.lowConfidenceSpans.map(({ start, end }) => ({ start, end })),
        prev: previousTeacherText(turns, index),
      });
    });

    const drain = async () => {
      if (running.current) return;
      running.current = true;
      while (queue.current.length > 0 && mounted.current && !halted.current) {
        const job = queue.current.shift()!;
        const controller = new AbortController();
        abort.current = controller;
        try {
          const response = await fetch(`/api/sessions/${sessionId}/analyze-turn`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              text: job.text,
              lowConfidenceSpans: job.spans,
              ...(job.prev ? { previousTeacherText: job.prev } : {}),
            }),
          });
          if (!response.ok) {
            const body = (await response.json().catch(() => null)) as {
              error?: { code?: string; details?: { missing?: string[] } };
            } | null;
            // Configuration or budget problems won't fix themselves mid-lesson.
            if (response.status === 503 || response.status === 429) {
              halted.current = true;
              const missing = body?.error?.details?.missing;
              setUnavailable(
                missing?.length
                  ? `Live notes are not configured (missing ${missing.join(", ")}).`
                  : response.status === 429
                    ? "Live notes are paused: you reached this hour’s limit."
                    : "Live notes are unavailable right now.",
              );
            }
            continue;
          }
          const body = (await response.json()) as { notes?: LiveNote[] };
          if (!mounted.current) break;
          setChecked((value) => value + 1);
          const fresh = (body.notes ?? []).map((note) => ({ ...note, turnId: job.turnId }));
          if (fresh.length > 0) setNotes((value) => [...fresh, ...value].slice(0, 30));
        } catch {
          if (!mounted.current) break;
          // A network blip loses one note; the end-of-lesson report still covers it.
        }
      }
      running.current = false;
    };
    void drain();
  }, [turns, enabled, sessionId]);

  const unverified = turns.filter(
    (turn) =>
      turn.role === "learner" &&
      turn.status === "final" &&
      !turn.confidence &&
      shouldAnalyzeTurn(turn.text, true),
  ).length;

  return { notes, checked, unverified, unavailable };
}
