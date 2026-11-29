"use client";

import {
  ArrowLeft,
  CheckCircle2,
  CircleStop,
  FileText,
  Hand,
  Lightbulb,
  MessageSquareText,
  Mic,
  MicOff,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Snail,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import { computeSpeechMetrics } from "@/ai/analysis/speech-metrics";
import { controlInstruction, MIN_SPEECH_SPEED } from "@/ai/conversation/controls";
import { CEFR_LEVELS, type CefrLevel } from "@/domain/cefr";
import { TEACHER_MODE_INFO, type SupportLanguage } from "@/domain/learning";
import type { SessionDto } from "@/domain/sessions";
import { MICROPHONE_ERROR_MESSAGES } from "@/lib/realtime/microphone";
import {
  RealtimeSessionController,
  type ClassroomFailure,
  type ClassroomSnapshot,
} from "@/lib/realtime/session-controller";
import { TranscriptSync, type TranscriptSyncStatus } from "@/lib/realtime/transcript-sync";
import { formatShortDuration, frenchTypography } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";

import { requestReport } from "@/features/reports/request-report";

import { completeSessionAction, markSessionLiveAction } from "./actions";
import { TranscriptPanel } from "./transcript-panel";

export const TEACHER_NAME = "Camille";

export interface ClassroomProps {
  session: SessionDto;
  title: string;
  subtitle: string;
  storeTranscripts: boolean;
  subtitlesEnabled: boolean;
  supportLanguage: SupportLanguage;
}

type FinishState =
  | { state: "idle" }
  | { state: "saving" }
  | {
      state: "done";
      durationSeconds: number | null;
      learnerTurns: number;
      report: { status: "writing" } | { status: "ready" } | { status: "failed"; message: string };
    }
  | { state: "error"; message: string };

function toLevel(level: string): CefrLevel {
  return (CEFR_LEVELS as readonly string[]).includes(level) ? (level as CefrLevel) : "B1";
}

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Elapsed live time; ticks only while the lesson is live. */
function useElapsedSeconds(running: boolean): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  return elapsed;
}

const SYNC_LABELS: Record<TranscriptSyncStatus, string> = {
  disabled: "Transcript not saved (privacy setting)",
  idle: "Transcript will be saved",
  saving: "Saving transcript…",
  saved: "Transcript saved",
  retrying: "Saving transcript — retrying…",
  error: "Transcript couldn’t be saved",
};

export function Classroom({
  session,
  title,
  subtitle,
  storeTranscripts,
  subtitlesEnabled,
  supportLanguage,
}: ClassroomProps) {
  // Construction is pure (no browser APIs), so it is safe during render; the
  // audio element is created on first connect, after the learner clicked "Join".
  const [controller] = useState(() => {
    const instance: RealtimeSessionController = new RealtimeSessionController({
      sessionId: session.id,
      // Pause thresholds come from the learner's settings (server plan); the
      // engine composes a level- and mode-appropriate nudge or offer of help.
      onPauseAction: (action) =>
        controlInstruction(action === "nudge" ? "pause_nudge" : "pause_help", {
          mode: session.mode,
          level: toLevel(session.level),
          supportLanguage,
          speechSpeed: instance.getSnapshot().speechSpeed ?? 1,
        })?.instructions ?? null,
    });
    return instance;
  });
  const [sync] = useState(
    () => new TranscriptSync({ sessionId: session.id, enabled: storeTranscripts }),
  );
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const syncStatus = useSyncExternalStore(sync.subscribe, sync.getStatus, sync.getStatus);
  const [finish, setFinish] = useState<FinishState>({ state: "idle" });
  const [showTranscript, setShowTranscript] = useState(subtitlesEnabled);
  const [liveWarning, setLiveWarning] = useState<string | null>(null);
  const [wasLive, setWasLive] = useState(false);
  const liveConfirmed = useRef(false);
  const markingLive = useRef(false);
  const elapsed = useElapsedSeconds(snapshot.phase === "live");

  // Mark the session active once connected, then keep the transcript in sync.
  useEffect(
    () =>
      controller.subscribe(() => {
        const current = controller.getSnapshot();
        if (current.phase === "live" && !liveConfirmed.current && !markingLive.current) {
          markingLive.current = true;
          void markSessionLiveAction(session.id).then((result) => {
            markingLive.current = false;
            if (result.ok) {
              liveConfirmed.current = true;
              setWasLive(true);
              sync.update(controller.getSnapshot().transcript.turns);
            } else {
              setLiveWarning(result.message);
            }
          });
        }
        if (liveConfirmed.current) sync.update(current.transcript.turns);
      }),
    [controller, sync, session.id],
  );

  // Never leave the microphone live: release it on unmount, when the route is
  // hidden by <Activity>, and when the tab closes. Pending turns are flushed.
  useEffect(() => {
    const leave = () => {
      controller.end();
      void sync.flush();
    };
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [controller, sync]);

  const controlContext = () => ({
    mode: session.mode,
    level: toLevel(session.level),
    supportLanguage,
    speechSpeed: controller.getSnapshot().speechSpeed ?? 1,
  });

  const applyControl = (control: "repeat_question" | "slow_down" | "explain") => {
    const instruction = controlInstruction(control, controlContext());
    if (!instruction) return;
    if (instruction.speechSpeed !== undefined) controller.setSpeechSpeed(instruction.speechSpeed);
    controller.steer(instruction.instructions);
  };

  const endLesson = async () => {
    setFinish({ state: "saving" });
    const current = controller.getSnapshot();
    const metrics = computeSpeechMetrics(
      current.transcript.turns.map((turn) => ({
        role: turn.role,
        text: turn.text,
        final: turn.status === "final",
        audioStartMs: turn.audioStartMs,
        audioEndMs: turn.audioEndMs,
      })),
      current.pause.metrics,
    );
    const learnerTurns = metrics.studentTurns;
    controller.end();
    await sync.flush();
    const result = await completeSessionAction(session.id, metrics);
    if (!result.ok) {
      setFinish({ state: "error", message: result.message });
      return;
    }
    const done = {
      state: "done" as const,
      durationSeconds: result.data.durationSeconds,
      learnerTurns,
    };
    setFinish({ ...done, report: { status: "writing" } });
    // With transcripts off, the turns are sent once for the report and not stored.
    const transient = storeTranscripts
      ? undefined
      : current.transcript.turns
          .filter((turn) => turn.status === "final" || turn.status === "interrupted")
          .filter((turn) => turn.text.trim())
          .slice(-400)
          .map((turn) => ({
            role: turn.role,
            text: turn.text.slice(0, 8000),
            lowConfidenceSpans: turn.confidence?.lowConfidenceSpans.map(({ start, end }) => ({
              start,
              end,
            })),
          }));
    const report = await requestReport(session.id, transient);
    setFinish({
      ...done,
      report: report.ok ? { status: "ready" } : { status: "failed", message: report.message },
    });
  };

  const header = (
    <ClassroomHeader
      title={title}
      subtitle={subtitle}
      session={session}
      snapshot={snapshot}
      elapsed={elapsed}
    />
  );

  const sessionEnded =
    session.status === "completed" || session.status === "abandoned" || session.status === "failed";

  let body: React.ReactNode;
  if (finish.state === "done") {
    body = <LessonSaved sessionId={session.id} finish={finish} syncStatus={syncStatus} />;
  } else if (finish.state === "saving") {
    body = <CenteredStatus label="Saving your lesson…" />;
  } else if (sessionEnded) {
    body = <SessionEnded />;
  } else if (snapshot.phase === "idle") {
    body = (
      <PreJoin
        level={session.level}
        storeTranscripts={storeTranscripts}
        onJoin={() => void controller.start()}
      />
    );
  } else if (snapshot.phase === "requesting_microphone") {
    body = <CenteredStatus label="Allow microphone access in your browser to continue…" />;
  } else if (snapshot.phase === "connecting") {
    body = <CenteredStatus label={`Connecting to ${TEACHER_NAME}…`} />;
  } else if (snapshot.phase === "failed" && snapshot.failure) {
    body = <FailureCard failure={snapshot.failure} onRetry={() => void controller.start()} />;
  } else if (snapshot.phase === "ended") {
    body = (
      <LeftLesson
        canFinish={wasLive}
        onRejoin={() => void controller.start()}
        onFinish={() => void endLesson()}
      />
    );
  } else {
    body = (
      <LiveStage
        snapshot={snapshot}
        showTranscript={showTranscript}
        syncStatus={syncStatus}
        warning={liveWarning}
        onToggleTranscript={() => setShowTranscript((value) => !value)}
        onToggleMute={() => controller.setMuted(!snapshot.muted)}
        onInterrupt={() => controller.interrupt()}
        onControl={applyControl}
        canExplain={session.mode !== "examiner"}
        onEnd={() => void endLesson()}
      />
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      {header}
      {finish.state === "error" ? (
        <div className="container-page pt-4">
          <Alert variant="destructive">
            <TriangleAlert aria-hidden />
            <AlertTitle>Your lesson couldn’t be finished</AlertTitle>
            <AlertDescription>{finish.message}</AlertDescription>
          </Alert>
        </div>
      ) : null}
      <div className="container-page flex flex-1 flex-col py-6">{body}</div>
    </div>
  );
}

function ClassroomHeader({
  title,
  subtitle,
  session,
  snapshot,
  elapsed,
}: {
  title: string;
  subtitle: string;
  session: SessionDto;
  snapshot: ClassroomSnapshot;
  elapsed: number;
}) {
  const status =
    snapshot.phase === "live"
      ? { label: "Live", variant: "success" as const }
      : snapshot.phase === "reconnecting"
        ? { label: "Reconnecting", variant: "warning" as const }
        : snapshot.phase === "connecting" || snapshot.phase === "requesting_microphone"
          ? { label: "Connecting", variant: "secondary" as const }
          : null;
  return (
    <header className="border-b bg-background">
      <div className="container-page flex flex-wrap items-center justify-between gap-3 py-4">
        <div className="min-w-0 space-y-1">
          <h1 className="truncate font-display text-xl font-medium sm:text-2xl" lang="fr">
            {frenchTypography(title)}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="brand">{session.level}</Badge>
            <Badge variant="outline">{TEACHER_MODE_INFO[session.mode].label}</Badge>
            {subtitle ? <span className="truncate">{subtitle}</span> : null}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {status ? (
            <Badge variant={status.variant} aria-live="polite">
              {status.label}
            </Badge>
          ) : null}
          {snapshot.phase === "live" ? (
            <span className="tabular text-sm text-muted-foreground" aria-label="Lesson time">
              {formatClock(elapsed)}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function CenteredStatus({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-3 py-16">
      <Spinner className="size-6" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function IllustratedTeacherBadge() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" tabIndex={0}>
          Illustrated teacher
        </Badge>
      </TooltipTrigger>
      <TooltipContent>
        No video avatar is configured. {TEACHER_NAME} is an AI voice, not a real person.
      </TooltipContent>
    </Tooltip>
  );
}

function PreJoin({
  level,
  storeTranscripts,
  onJoin,
}: {
  level: string;
  storeTranscripts: boolean;
  onJoin: () => void;
}) {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="items-center text-center">
        <TeacherPortrait size="md" className="mb-2" />
        <CardTitle className="font-display text-2xl font-medium">Ready when you are</CardTitle>
        <CardDescription>
          {TEACHER_NAME}, your AI teacher, will greet you in French and adapt to your level ({level}
          ). Speak naturally — you can pause to think.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex justify-center">
          <Button variant="brand" size="lg" onClick={onJoin}>
            <Mic /> Join the lesson
          </Button>
        </div>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <Mic className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              Use headphones if you can, so the teacher doesn’t hear herself.{" "}
              <Link href="/settings#microphone" className="text-brand hover:underline">
                Test your microphone
              </Link>
            </span>
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            Your voice is streamed live to the AI teacher and is never recorded as audio.
          </li>
          <li className="flex gap-2">
            <MessageSquareText className="mt-0.5 size-4 shrink-0" aria-hidden />
            {storeTranscripts ? (
              <>The text transcript is saved to your history.</>
            ) : (
              <>
                Transcripts are off: nothing is saved.{" "}
                <Link href="/settings#privacy" className="text-brand hover:underline">
                  Privacy settings
                </Link>
              </>
            )}
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}

function failureCopy(failure: ClassroomFailure): { title: string; help: string; retry: boolean } {
  if (failure.kind === "microphone") {
    return { ...MICROPHONE_ERROR_MESSAGES[failure.code], retry: true };
  }
  if (failure.kind === "credentials") {
    if (failure.code === "NOT_CONFIGURED") {
      return {
        title: "The AI teacher isn’t available on this deployment",
        help: failure.missing?.length
          ? `An administrator needs to configure ${failure.missing.join(", ")}. No simulated teacher is shown instead.`
          : "An administrator needs to check the voice service configuration. No simulated teacher is shown instead.",
        retry: false,
      };
    }
    if (failure.code === "INVALID_STATE") {
      return { title: "This lesson has ended", help: failure.message, retry: false };
    }
    return {
      title: "We couldn’t start the lesson",
      help: failure.message,
      retry: failure.code !== "RATE_LIMITED",
    };
  }
  return {
    title: `We couldn’t connect to ${TEACHER_NAME}`,
    help: "Check your internet connection (a VPN or firewall can block voice calls), then try again.",
    retry: true,
  };
}

function FailureCard({ failure, onRetry }: { failure: ClassroomFailure; onRetry: () => void }) {
  const copy = failureCopy(failure);
  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <Alert variant="destructive">
        {failure.kind === "connection" ? <WifiOff aria-hidden /> : <TriangleAlert aria-hidden />}
        <AlertTitle>{copy.title}</AlertTitle>
        <AlertDescription>{copy.help}</AlertDescription>
      </Alert>
      <div className="flex flex-wrap gap-3">
        {copy.retry ? (
          <Button onClick={onRetry}>
            <RefreshCw /> Try again
          </Button>
        ) : null}
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <ArrowLeft /> Back to dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}

function SessionEnded() {
  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <Alert variant="default">
        <CheckCircle2 aria-hidden />
        <AlertTitle>This lesson has ended</AlertTitle>
        <AlertDescription>
          Start a new lesson from your dashboard to keep practising.
        </AlertDescription>
      </Alert>
      <Button variant="outline" asChild>
        <Link href="/dashboard">
          <ArrowLeft /> Back to dashboard
        </Link>
      </Button>
    </div>
  );
}

function LeftLesson({
  canFinish,
  onRejoin,
  onFinish,
}: {
  canFinish: boolean;
  onRejoin: () => void;
  onFinish: () => void;
}) {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <CardTitle>You left the lesson</CardTitle>
        <CardDescription>
          The microphone is off. Rejoin to continue the conversation where you stopped, or finish
          the lesson now.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button onClick={onRejoin}>
          <Mic /> Rejoin
        </Button>
        {canFinish ? (
          <Button variant="outline" onClick={onFinish}>
            <CircleStop /> Finish lesson
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function LessonSaved({
  sessionId,
  finish,
  syncStatus,
}: {
  sessionId: string;
  finish: Extract<FinishState, { state: "done" }>;
  syncStatus: TranscriptSyncStatus;
}) {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle2 className="size-5 text-success" aria-hidden /> Lesson finished — bravo !
        </CardTitle>
        <CardDescription>
          Your teacher is writing feedback on what you said: skills, corrections and next steps.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-muted-foreground">Time</dt>
            <dd className="tabular text-lg font-semibold">
              {finish.durationSeconds === null ? "—" : formatShortDuration(finish.durationSeconds)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Your turns</dt>
            <dd className="tabular text-lg font-semibold">{finish.learnerTurns}</dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">{SYNC_LABELS[syncStatus]}</p>
        <div aria-live="polite">
          {finish.report.status === "writing" ? (
            <p className="flex items-center gap-2 text-sm">
              <Spinner className="size-4" /> Writing your report…
            </p>
          ) : finish.report.status === "failed" ? (
            <p role="alert" className="text-sm text-destructive">
              {finish.report.message}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3">
          {finish.report.status !== "writing" ? (
            <Button variant={finish.report.status === "ready" ? "brand" : "default"} asChild>
              <Link href={`/reports/${sessionId}`}>
                <FileText />{" "}
                {finish.report.status === "ready" ? "See your report" : "Open report page"}
              </Link>
            </Button>
          ) : null}
          <Button variant="outline" asChild>
            <Link href="/dashboard">
              <ArrowLeft /> Back to dashboard
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function LiveStage({
  snapshot,
  showTranscript,
  syncStatus,
  warning,
  onToggleTranscript,
  onToggleMute,
  onInterrupt,
  onControl,
  canExplain,
  onEnd,
}: {
  snapshot: ClassroomSnapshot;
  showTranscript: boolean;
  syncStatus: TranscriptSyncStatus;
  warning: string | null;
  onToggleTranscript: () => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onControl: (control: "repeat_question" | "slow_down" | "explain") => void;
  canExplain: boolean;
  onEnd: () => void;
}) {
  const { transcript, muted } = snapshot;
  const activity = transcript.learnerSpeaking
    ? "Listening to you…"
    : transcript.teacherSpeaking
      ? `${TEACHER_NAME} is speaking`
      : muted
        ? "Your microphone is muted"
        : "Your turn — take your time";

  return (
    <div className="grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section
        aria-label="Classroom"
        className="flex flex-col items-center justify-center gap-5 rounded-3xl border bg-card px-6 py-10"
      >
        {snapshot.phase === "reconnecting" ? (
          <Alert variant="warning" className="max-w-sm">
            <WifiOff aria-hidden />
            <AlertTitle>Connection lost</AlertTitle>
            <AlertDescription>
              Reconnecting (attempt {snapshot.reconnectAttempts})… your conversation is kept.
            </AlertDescription>
          </Alert>
        ) : null}
        <TeacherPortrait speaking={transcript.teacherSpeaking} />
        <div className="space-y-2 text-center">
          <p className="font-medium">
            {TEACHER_NAME} <span className="text-muted-foreground">· AI teacher</span>
          </p>
          <IllustratedTeacherBadge />
        </div>
        <p
          role="status"
          className={cn(
            "flex items-center gap-2 text-sm",
            transcript.learnerSpeaking ? "text-brand" : "text-muted-foreground",
          )}
        >
          {transcript.learnerSpeaking ? <Mic className="size-4" aria-hidden /> : null}
          {activity}
        </p>
        {warning ? (
          <p role="alert" className="max-w-sm text-center text-xs text-destructive">
            {warning}
          </p>
        ) : null}
        <div
          role="group"
          aria-label="Ask the teacher"
          className="flex flex-wrap items-center justify-center gap-2"
        >
          <Button variant="secondary" size="sm" onClick={() => onControl("repeat_question")}>
            <Repeat /> Repeat
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onControl("slow_down")}
            disabled={(snapshot.speechSpeed ?? 1) <= MIN_SPEECH_SPEED}
          >
            <Snail /> Slower
          </Button>
          {canExplain ? (
            <Button variant="secondary" size="sm" onClick={() => onControl("explain")}>
              <Lightbulb /> Explain
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            variant={muted ? "secondary" : "outline"}
            onClick={onToggleMute}
            aria-pressed={muted}
          >
            {muted ? <MicOff /> : <Mic />} {muted ? "Unmute" : "Mute"}
          </Button>
          {transcript.teacherSpeaking ? (
            <Button variant="outline" onClick={onInterrupt}>
              <Hand /> Interrupt
            </Button>
          ) : null}
          <Button variant="outline" onClick={onToggleTranscript} aria-pressed={showTranscript}>
            <MessageSquareText /> Transcript
          </Button>
          <Button variant="destructive" onClick={onEnd}>
            <CircleStop /> End lesson
          </Button>
        </div>
      </section>

      <section
        aria-label="Transcript"
        className={cn(
          "flex min-h-80 flex-col rounded-3xl border bg-card",
          !showTranscript && "hidden lg:flex",
        )}
      >
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="text-sm font-semibold">Transcript</h2>
          <span className="text-xs text-muted-foreground">{SYNC_LABELS[syncStatus]}</span>
        </div>
        {showTranscript ? (
          <TranscriptPanel
            turns={transcript.turns}
            teacherName={TEACHER_NAME}
            className="max-h-[60dvh] flex-1 p-5"
          />
        ) : (
          <p className="p-5 text-sm text-muted-foreground">
            Transcript hidden. Turn it on to read along.
          </p>
        )}
      </section>
    </div>
  );
}
