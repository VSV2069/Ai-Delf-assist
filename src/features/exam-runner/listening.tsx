"use client";

import { Headphones, Play, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { formatClock } from "@/ai/exam/exam-machine";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";

type AudioState =
  { status: "loading" } | { status: "ready"; url: string } | { status: "error"; message: string };

type FetchResult = { ok: true; blob: Blob } | { ok: false; message: string };

/**
 * One request per session, even when effects run twice (development) or the
 * route remounts: each synthesis costs a provider call and rate-limit budget.
 * Failed requests are forgotten so "Try again" asks again.
 */
const requests = new Map<string, Promise<FetchResult>>();

async function requestExamAudio(sessionId: string): Promise<FetchResult> {
  try {
    const response = await fetch(`/api/sessions/${sessionId}/exam-audio`, { method: "POST" });
    if (response.ok) return { ok: true, blob: await response.blob() };
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string; details?: { missing?: string[] } };
    } | null;
    const missing = body?.error?.details?.missing;
    return {
      ok: false,
      message: missing?.length
        ? `The audio document is not configured on this deployment (missing ${missing.join(", ")}).`
        : (body?.error?.message ?? "The audio document could not be prepared. Please try again."),
    };
  } catch {
    return { ok: false, message: "Check your internet connection and try again." };
  }
}

function examAudio(sessionId: string): Promise<FetchResult> {
  let pending = requests.get(sessionId);
  if (!pending) {
    pending = requestExamAudio(sessionId).then((result) => {
      if (!result.ok) requests.delete(sessionId);
      return result;
    });
    requests.set(sessionId, pending);
  }
  return pending;
}

/** Plays from the beginning, reporting progress; no pause or seek controls are offered. */
function playFromStart(
  player: HTMLAudioElement,
  on: {
    progress: (current: number, duration: number) => void;
    ended: () => void;
    failed: () => void;
  },
) {
  player.currentTime = 0;
  player.ontimeupdate = () =>
    on.progress(player.currentTime, Number.isFinite(player.duration) ? player.duration : 0);
  player.onended = on.ended;
  void player.play().catch(on.failed);
}

export interface ListeningPhaseProps {
  sessionId: string;
  title: string;
  /** Current listening, from 1. */
  play: number;
  listenings: number;
  /** Called when a listening has played to the end. */
  onEnded: () => void;
}

/**
 * The DALF C2 audio document, heard a fixed number of times before
 * preparation. No pausing or seeking, as in the test. Read by an AI voice
 * from an original practice script, and labelled as such.
 */
export function ListeningPhase({
  sessionId,
  title,
  play,
  listenings,
  onEnded,
}: ListeningPhaseProps) {
  const [audio, setAudio] = useState<AudioState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState({ current: 0, duration: 0 });
  const element = useRef<HTMLAudioElement | null>(null);
  const onEndedRef = useRef(onEnded);

  useEffect(() => {
    onEndedRef.current = onEnded;
  });

  // Fetch once; release the audio when leaving (also when the route is hidden).
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    void examAudio(sessionId).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        url = URL.createObjectURL(result.blob);
        setAudio({ status: "ready", url });
      } else {
        setAudio({ status: "error", message: result.message });
      }
    });
    return () => {
      cancelled = true;
      element.current?.pause();
      element.current = null;
      if (url) URL.revokeObjectURL(url);
    };
  }, [sessionId, attempt]);

  const start = () => {
    if (audio.status !== "ready") return;
    const player = element.current ?? new Audio(audio.url);
    element.current = player;
    setPosition((value) => ({ ...value, current: 0 }));
    setPlaying(true);
    playFromStart(player, {
      progress: (current, duration) => setPosition({ current, duration }),
      ended: () => {
        setPlaying(false);
        onEndedRef.current();
      },
      failed: () => setPlaying(false),
    });
  };

  const percent = position.duration > 0 ? (position.current / position.duration) * 100 : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="brand">
            Listening {play} of {listenings}
          </Badge>
          <Badge variant="outline">AI voice · original practice script</Badge>
        </div>
        <CardTitle className="flex items-center gap-2">
          <Headphones className="size-4 text-brand" aria-hidden />
          <span lang="fr">{title}</span>
        </CardTitle>
        <CardDescription>
          This document is read by an AI voice (OpenAI text-to-speech) from an original text written
          for this app — not an official recording, and shorter than the real one. You hear it{" "}
          {listenings === 2 ? "twice" : `${listenings} times`}, without pausing, then you prepare.
          You can take notes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {audio.status === "loading" ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> Preparing the audio document…
          </p>
        ) : audio.status === "error" ? (
          <Alert variant="warning">
            <TriangleAlert aria-hidden />
            <AlertTitle>The audio document isn’t available</AlertTitle>
            <AlertDescription>
              <p>{audio.message}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setAudio({ status: "loading" });
                  setAttempt((value) => value + 1);
                }}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <Progress
              value={percent}
              aria-label={`Listening progress ${formatClock(position.current * 1000)}`}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="tabular text-muted-foreground">
                {formatClock(position.current * 1000)}
                {position.duration > 0 ? ` / ${formatClock(position.duration * 1000)}` : ""}
              </span>
              {playing ? (
                <span role="status" className="text-muted-foreground">
                  Playing — listening {play} of {listenings}
                </span>
              ) : (
                <Button variant="brand" onClick={start}>
                  <Play /> {play === 1 ? "Start listening" : "Listen a second time"}
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
