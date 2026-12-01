"use client";

import {
  ArrowLeft,
  CheckCircle2,
  CircleCheck,
  CircleStop,
  ClipboardCheck,
  FileText,
  Headphones,
  Hourglass,
  Info,
  Mic,
  MicOff,
  Repeat,
  SkipForward,
  Subtitles,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { computeSpeechMetrics } from "@/ai/analysis/speech-metrics";
import { controlInstruction } from "@/ai/conversation/controls";
import {
  examClock,
  finishExam,
  finishListening,
  finishPreparation,
  formatClock,
  initialExamState,
  nextStage,
  startExam,
  type ExamState,
} from "@/ai/exam/exam-machine";
import { EXAM_END_NOTE, stageStartNote } from "@/ai/exam/instructions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { SupportLanguage } from "@/domain/learning";
import { REPORT_DISCLAIMER } from "@/domain/reports";
import { getExam } from "@/exams/catalog";
import { requestReport, transientTurns } from "@/features/reports/request-report";
import { TeacherAvatar } from "@/features/classroom/teacher-avatar";
import { currentCaption } from "@/features/classroom/teacher-stage";
import { AVATAR_LABELS, type AvatarKind } from "@/lib/avatar/types";
import { MICROPHONE_ERROR_MESSAGES } from "@/lib/realtime/microphone";
import { RealtimeSessionController } from "@/lib/realtime/session-controller";
import { TranscriptSync } from "@/lib/realtime/transcript-sync";
import type { ExamRunData } from "@/server/exam-sessions";

import { finishExamAction, markExamLiveAction } from "./actions";
import { CandidateMaterialCard } from "./candidate-material";
import { ListeningPhase } from "./listening";

const EXAMINER_NAME = "Examiner";
/** Give the examiner time to say goodbye after the last task. */
const GOODBYE_TIMEOUT_MS = 12_000;

type ReportState =
  { status: "writing" } | { status: "ready" } | { status: "failed"; message: string };

type Outcome =
  | { status: "completed" | "abandoned"; durationSeconds: number | null; report?: ReportState }
  | { error: string };

export interface ExamRunnerProps {
  data: ExamRunData;
  avatar: AvatarKind;
  storeTranscripts: boolean;
  supportLanguage: SupportLanguage;
  /** Provider data-use notice to show in the briefing (e.g. Gemini free tier). */
  dataUseNotice?: string | null;
}

export function ExamRunner({
  data,
  avatar,
  storeTranscripts,
  supportLanguage,
  dataUseNotice = null,
}: ExamRunnerProps) {
  const exam = getExam(data.code);
  const sessionId = data.session.id;
  const [controller] = useState(() => {
    const instance: RealtimeSessionController = new RealtimeSessionController({
      sessionId,
      // Neutral examiner phrases only (no hints) when the candidate is silent.
      onPauseAction: (action) =>
        controlInstruction(action === "nudge" ? "pause_nudge" : "pause_help", {
          mode: "examiner",
          level: exam.level,
          supportLanguage,
          speechSpeed: instance.getSnapshot().speechSpeed ?? 1,
        })?.instructions ?? null,
    });
    return instance;
  });
  const [sync] = useState(() => new TranscriptSync({ sessionId, enabled: storeTranscripts }));
  // The renderer actually shown (fallbacks included), for an honest label.
  const [avatarKind, setAvatarKind] = useState(avatar);
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const [examState, setExamState] = useState<ExamState>(initialExamState);
  const [now, setNow] = useState(0);
  const [notes, setNotes] = useState("");
  const [subtitles, setSubtitles] = useState(false);
  const [finishing, setFinishing] = useState<"no" | "goodbye" | "saving">("no");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const examRef = useRef(examState);
  const startRequested = useRef(false);
  const liveConfirmed = useRef(false);
  const finalizing = useRef(false);
  /** Transcript length when the end note was sent: the goodbye comes after it. */
  const goodbyeAfter = useRef<number | null>(null);

  useEffect(() => {
    examRef.current = examState;
  });

  const finalize = async (state: ExamState, status: "completed" | "abandoned") => {
    if (finalizing.current) return;
    finalizing.current = true;
    setFinishing("saving");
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
    controller.end();
    await sync.flush();
    const result = await finishExamAction(sessionId, status, state.stageTimings, metrics);
    if (!result.ok) {
      setOutcome({ error: result.message });
      return;
    }
    const done = {
      status: result.data.status === "completed" ? ("completed" as const) : ("abandoned" as const),
      durationSeconds: result.data.durationSeconds,
    };
    if (done.status !== "completed") {
      setOutcome(done);
      return;
    }
    setOutcome({ ...done, report: { status: "writing" } });
    // With transcripts off, the turns are sent once for the rating and not stored.
    const report = await requestReport(
      sessionId,
      storeTranscripts ? undefined : transientTurns(current.transcript.turns),
    );
    setOutcome({
      ...done,
      report: report.ok ? { status: "ready" } : { status: "failed", message: report.message },
    });
  };

  /** Moves to the next task (or the end), telling the examiner. */
  const advance = (from: ExamState, at: number) => {
    const next = nextStage(from, exam, at, controller.getSnapshot().transcript.turns.length);
    setExamState(next);
    examRef.current = next;
    if (next.phase.kind === "stage") {
      const note = stageStartNote(exam, next.phase.index);
      if (note) controller.steer(note);
    } else if (next.phase.kind === "finished") {
      setFinishing("goodbye");
      goodbyeAfter.current = controller.getSnapshot().transcript.turns.length;
      controller.steer(EXAM_END_NOTE);
      setTimeout(() => void finalize(next, "completed"), GOODBYE_TIMEOUT_MS);
    }
  };

  // Clock: timers, automatic end of preparation and of each task.
  useEffect(() => {
    if (examState.phase.kind !== "preparation" && examState.phase.kind !== "stage") return;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      const state = examRef.current;
      const clock = examClock(state, exam, at);
      if (!clock.mustAdvance) return;
      if (state.phase.kind === "preparation" && !startRequested.current) {
        startRequested.current = true;
        void controller.start();
      } else if (state.phase.kind === "stage" && controller.getSnapshot().phase === "live") {
        advance(state, at);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the clock only restarts on phase changes
  }, [examState.phase.kind]);

  // Connection: task 1 starts when the examiner is live; sync starts once active.
  useEffect(
    () =>
      controller.subscribe(() => {
        const current = controller.getSnapshot();
        if (current.phase === "live" && examRef.current.phase.kind === "preparation") {
          const started = finishPreparation(
            examRef.current,
            exam,
            Date.now(),
            controller.getSnapshot().transcript.turns.length,
          );
          examRef.current = started;
          setExamState(started);
          void markExamLiveAction(sessionId).then((result) => {
            if (result.ok) {
              liveConfirmed.current = true;
              sync.update(controller.getSnapshot().transcript.turns);
            }
          });
        }
        if (liveConfirmed.current) sync.update(current.transcript.turns);
        // The examiner has finished saying goodbye.
        const turns = current.transcript.turns;
        if (
          goodbyeAfter.current !== null &&
          turns.slice(goodbyeAfter.current).some((turn) => turn.role === "teacher") &&
          !current.transcript.teacherSpeaking &&
          !current.transcript.activeResponseId &&
          turns.at(-1)?.role === "teacher" &&
          turns.at(-1)?.status === "final"
        ) {
          void finalize(examRef.current, "completed");
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subscribe once per controller
    [controller, sync],
  );

  // Never leave the microphone on (unmount, hidden route, tab closed).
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

  const beginTest = () => {
    if (startRequested.current && snapshot.phase !== "failed") return;
    startRequested.current = true;
    void controller.start();
  };

  const endEarly = () => {
    const state = finishExam(examRef.current, Date.now());
    setExamState(state);
    void finalize(state, "abandoned");
  };

  // ── Render ────────────────────────────────────────────────────────────
  if (outcome)
    return <ExamDone exam={exam} state={examState} outcome={outcome} sessionId={sessionId} />;

  if (!data.teacherAvailable) {
    return (
      <Shell>
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertTitle>The AI examiner isn’t available on this deployment</AlertTitle>
          <AlertDescription>
            An administrator needs to configure an AI provider key (GEMINI_API_KEY or
            OPENAI_API_KEY). No simulated examiner is shown instead.
          </AlertDescription>
        </Alert>
      </Shell>
    );
  }

  if (
    data.attemptStatus !== "in_progress" ||
    ["completed", "abandoned", "failed"].includes(data.session.status)
  ) {
    return (
      <Shell>
        <Alert>
          <Info aria-hidden />
          <AlertTitle>This simulation has ended</AlertTitle>
          <AlertDescription>
            {data.attemptStatus === "completed"
              ? "Your feedback against the grid is on its report page."
              : "Start a new one from the Exam Center."}
          </AlertDescription>
        </Alert>
        <div className="flex flex-wrap gap-3">
          {data.attemptStatus === "completed" ? (
            <Button asChild>
              <Link href={`/reports/${sessionId}`}>
                <FileText /> View feedback
              </Link>
            </Button>
          ) : null}
          <BackToCenter />
        </div>
      </Shell>
    );
  }

  // Reloaded during a live exam: timed tests can't be resumed honestly.
  if (data.session.status === "active" && examState.phase.kind === "briefing") {
    return (
      <Shell>
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertTitle>This simulation was interrupted</AlertTitle>
          <AlertDescription>
            Timed exams can’t be resumed. Close this attempt and start a new one when you’re ready.
          </AlertDescription>
        </Alert>
        <Button
          onClick={() => void finalize(examState, "abandoned")}
          loading={finishing === "saving"}
        >
          Close this attempt
        </Button>
      </Shell>
    );
  }

  const clock = examClock(examState, exam, now);

  if (examState.phase.kind === "briefing") {
    return (
      <Shell>
        <Card>
          <CardHeader>
            <div className="flex flex-wrap gap-2">
              <Badge variant="brand">{exam.level}</Badge>
              <Badge variant="outline">Practice simulation</Badge>
            </div>
            <CardTitle className="font-display text-3xl font-medium">
              {exam.name} — speaking test
            </CardTitle>
            <CardDescription>Scenario: {data.scenarioTitle}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-sm">
            <ol className="space-y-2">
              {exam.preparation.listenings > 0 ? (
                <li className="flex gap-2">
                  <Headphones className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{" "}
                  Listening: an audio document, played {exam.preparation.listenings} times.
                </li>
              ) : null}
              {exam.preparation.minutes > 0 ? (
                <li className="flex gap-2">
                  <Hourglass className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{" "}
                  Preparation: {exam.preparation.minutes} min for{" "}
                  {exam.preparation.forStages
                    .map((key) => `task ${exam.stages.findIndex((item) => item.key === key) + 1}`)
                    .join(" and ")}{" "}
                  (no examiner yet).
                </li>
              ) : null}
              {exam.stages.map((stage, index) => (
                <li key={stage.key} className="flex gap-2">
                  <ClipboardCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                  Task {index + 1} — {stage.title} ({stage.duration.min}–{stage.duration.max} min)
                </li>
              ))}
            </ol>
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                The AI examiner stays neutral: no hints, no corrections, no comments on your level.
              </li>
              <li>
                Tasks move on automatically when their time is up; you can finish a task once its
                minimum time has passed.
              </li>
              <li>Your notes stay on this device and are not saved or sent.</li>
              {dataUseNotice ? (
                <li className="text-warning-foreground dark:text-warning">
                  <span role="note">{dataUseNotice}</span>
                </li>
              ) : null}
              <li>{REPORT_DISCLAIMER}</li>
            </ul>
            <Button
              variant="brand"
              size="lg"
              onClick={() => setExamState(startExam(examState, exam, Date.now(), 0))}
            >
              {exam.preparation.listenings > 0
                ? "Start: listen to the document"
                : exam.preparation.minutes > 0
                  ? "Start preparation"
                  : "Start the test"}
            </Button>
          </CardContent>
        </Card>
      </Shell>
    );
  }

  const notesCard = (
    <Card>
      <CardHeader>
        <CardTitle>Your notes</CardTitle>
        <CardDescription>Only on this device — never saved or sent.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="exam-notes" className="sr-only">
          Preparation notes
        </Label>
        <Textarea
          id="exam-notes"
          rows={10}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </CardContent>
    </Card>
  );

  if (examState.phase.kind === "listening") {
    const audioMaterial = Object.values(data.materials).find(
      (item) => item?.type === "audio_document",
    );
    return (
      <Shell wide>
        <h1 className="font-display text-2xl font-medium">Listening</h1>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <ListeningPhase
            sessionId={sessionId}
            title={audioMaterial?.type === "audio_document" ? audioMaterial.titleFr : "Document"}
            play={examState.phase.play}
            listenings={exam.preparation.listenings}
            onEnded={() => {
              const next = finishListening(examRef.current, exam, Date.now());
              examRef.current = next;
              setExamState(next);
            }}
          />
          {notesCard}
        </div>
      </Shell>
    );
  }

  if (examState.phase.kind === "preparation") {
    const prepStages = exam.stages.filter((stage) =>
      exam.preparation.forStages.includes(stage.key),
    );
    const connecting =
      snapshot.phase === "requesting_microphone" || snapshot.phase === "connecting";
    return (
      <Shell wide>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-medium">Preparation</h1>
          <p
            className="tabular text-2xl font-semibold"
            aria-live="off"
            aria-label={`Preparation time left ${formatClock(clock.preparationRemainingMs ?? 0)}`}
          >
            {formatClock(clock.preparationRemainingMs ?? 0)}
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            {prepStages.map((stage) => {
              const material = data.materials[stage.key];
              const title = `Task ${exam.stages.indexOf(stage) + 1} — ${stage.title}`;
              return material ? (
                <CandidateMaterialCard key={stage.key} material={material} title={title} />
              ) : (
                // Tasks prepared without a document of their own (e.g. the debate that follows).
                <Card key={stage.key}>
                  <CardHeader>
                    <CardTitle>{title}</CardTitle>
                    <CardDescription>{stage.candidateBriefEn}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
          {notesCard}
        </div>
        {snapshot.phase === "failed" && snapshot.failure ? (
          <ConnectionProblem failure={snapshot.failure} />
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="brand" size="lg" onClick={beginTest} loading={connecting}>
            <Mic /> {snapshot.phase === "failed" ? "Try again" : "I’m ready — start the test"}
          </Button>
          {connecting ? (
            <span className="text-sm text-muted-foreground">Connecting to the examiner…</span>
          ) : null}
        </div>
      </Shell>
    );
  }

  if (examState.phase.kind === "finished" || finishing !== "no") {
    return (
      <Shell>
        <div role="status" className="flex flex-col items-center gap-3 py-16 text-center">
          <Spinner className="size-6" />
          <p className="text-sm text-muted-foreground">
            {finishing === "saving"
              ? "Saving your simulation…"
              : "The examiner is closing the test…"}
          </p>
        </div>
      </Shell>
    );
  }

  const index = examState.phase.index;
  const stage = exam.stages[index]!;
  const material = data.materials[stage.key];
  const last = index === exam.stages.length - 1;
  const caption = subtitles ? currentCaption(snapshot) : null;

  return (
    <Shell wide>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Task {index + 1} of {exam.stages.length}
            </p>
            <h1 className="font-display text-2xl font-medium">
              {stage.title}{" "}
              <span className="text-base text-muted-foreground" lang="fr">
                · {stage.officialName}
              </span>
            </h1>
          </div>
          <div className="text-right">
            <p
              className="tabular text-2xl font-semibold"
              aria-label={`Time in this task ${formatClock(clock.stageElapsedMs ?? 0)}`}
            >
              {formatClock(clock.stageElapsedMs ?? 0)}
            </p>
            <p className="text-xs text-muted-foreground">
              target {stage.duration.min}–{stage.duration.max} min
            </p>
          </div>
        </div>
        <Progress value={clock.progress * 100} aria-label="Progress through the test" />
      </header>

      {snapshot.phase === "reconnecting" ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertTitle>Connection lost</AlertTitle>
          <AlertDescription>
            Reconnecting to the examiner… the timer keeps running, as in a real test.
          </AlertDescription>
        </Alert>
      ) : null}
      {snapshot.phase === "failed" && snapshot.failure ? (
        <ConnectionProblem failure={snapshot.failure} />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section
          aria-label="Examiner"
          className="relative flex flex-col items-center gap-4 rounded-3xl border bg-card px-6 py-8"
        >
          <TeacherAvatar
            sessionId={sessionId}
            preferred={avatar}
            stream={snapshot.remoteStream}
            speaking={snapshot.transcript.teacherSpeaking}
            listening={snapshot.transcript.learnerSpeaking}
            interruptions={0}
            onKindChange={setAvatarKind}
            onOwnsAudioChange={(owns) => controller.setTeacherAudioMuted(owns)}
          />
          <div className="space-y-1 text-center">
            <p className="font-medium">
              {EXAMINER_NAME} <span className="text-muted-foreground">· AI, not a real person</span>
            </p>
            <Badge variant="outline">
              {AVATAR_LABELS[avatarKind].badge}
            </Badge>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {snapshot.transcript.learnerSpeaking
              ? "Listening to you…"
              : snapshot.transcript.teacherSpeaking
                ? "The examiner is speaking"
                : "Your turn"}
          </p>
          {caption ? (
            <p
              aria-hidden
              lang="fr"
              className="w-full rounded-xl bg-foreground/80 px-4 py-2 text-center text-sm text-background"
            >
              {caption}
            </p>
          ) : null}
        </section>
        <div className="space-y-4">
          {material ? (
            <CandidateMaterialCard
              material={material}
              title={`Task ${index + 1} — ${stage.title}`}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>
                  Task {index + 1} — {stage.title}
                </CardTitle>
                <CardDescription>{stage.candidateBriefEn}</CardDescription>
              </CardHeader>
            </Card>
          )}
          {notes ? (
            <details className="rounded-2xl border bg-card p-4 text-sm">
              <summary className="cursor-pointer font-medium">Your preparation notes</summary>
              <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{notes}</p>
            </details>
          ) : null}
        </div>
      </div>

      <div
        role="toolbar"
        aria-label="Exam controls"
        className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur-md lg:static lg:mx-0 lg:rounded-2xl lg:border lg:bg-card"
      >
        <Button
          variant={snapshot.muted ? "secondary" : "outline"}
          aria-pressed={snapshot.muted}
          onClick={() => controller.setMuted(!snapshot.muted)}
        >
          {snapshot.muted ? <MicOff /> : <Mic />} {snapshot.muted ? "Unmute" : "Mute"}
        </Button>
        {snapshot.learnerTurnOpen ? (
          <Button variant="brand" onClick={() => controller.finishSpeaking()}>
            <CircleCheck /> I’ve finished
          </Button>
        ) : null}
        <Button
          variant="secondary"
          onClick={() => {
            const instruction = controlInstruction("repeat_question", {
              mode: "examiner",
              level: exam.level,
              supportLanguage,
              speechSpeed: snapshot.speechSpeed ?? 1,
            });
            if (instruction) controller.steer(instruction.instructions);
          }}
        >
          <Repeat /> Ask to repeat
        </Button>
        <Button
          variant="outline"
          aria-pressed={subtitles}
          onClick={() => setSubtitles((value) => !value)}
        >
          <Subtitles /> Subtitles
        </Button>
        <Button
          disabled={!clock.canAdvance || snapshot.phase !== "live"}
          onClick={() => advance(examRef.current, Date.now())}
        >
          <SkipForward /> {last ? "Finish the test" : "Finish this task"}
        </Button>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive">
              <CircleStop /> End simulation
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>End the simulation now?</DialogTitle>
              <DialogDescription>
                It will be saved as ended early and won’t be scored.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Keep going</Button>
              </DialogClose>
              <Button variant="destructive" onClick={endEarly}>
                End simulation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {!clock.canAdvance && snapshot.phase === "live" ? (
        <p className="text-center text-xs text-muted-foreground">
          You can finish this task after {stage.duration.min} min. It ends automatically at{" "}
          {stage.duration.max} min.
        </p>
      ) : null}
    </Shell>
  );
}

function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="container-page flex flex-1 flex-col py-6">
      <div className={wide ? "space-y-5" : "mx-auto w-full max-w-2xl space-y-5"}>{children}</div>
    </div>
  );
}

function BackToCenter() {
  return (
    <Button variant="outline" asChild>
      <Link href="/exams">
        <ArrowLeft /> Back to the Exam Center
      </Link>
    </Button>
  );
}

function ConnectionProblem({
  failure,
}: {
  failure: NonNullable<ReturnType<RealtimeSessionController["getSnapshot"]>["failure"]>;
}) {
  const copy =
    failure.kind === "microphone"
      ? MICROPHONE_ERROR_MESSAGES[failure.code]
      : failure.kind === "credentials"
        ? { title: "The examiner couldn’t start", help: failure.message }
        : {
            title: "We couldn’t connect to the examiner",
            help: "Check your internet connection, then try again.",
          };
  return (
    <Alert variant="destructive">
      <TriangleAlert aria-hidden />
      <AlertTitle>{copy.title}</AlertTitle>
      <AlertDescription>{copy.help}</AlertDescription>
    </Alert>
  );
}

function ExamDone({
  exam,
  state,
  outcome,
  sessionId,
}: {
  exam: ReturnType<typeof getExam>;
  state: ExamState;
  outcome: Outcome;
  sessionId: string;
}) {
  if ("error" in outcome) {
    return (
      <Shell>
        <Alert variant="destructive">
          <TriangleAlert aria-hidden />
          <AlertTitle>Your simulation couldn’t be saved</AlertTitle>
          <AlertDescription>{outcome.error}</AlertDescription>
        </Alert>
        <BackToCenter />
      </Shell>
    );
  }
  const completed = outcome.status === "completed";
  return (
    <Shell>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" aria-hidden />
            {completed ? `${exam.name} simulation complete` : "Simulation ended early"}
          </CardTitle>
          <CardDescription>
            {completed
              ? "Your answers are rated against each criterion of the grid."
              : "Ended-early simulations are kept in your history but not rated."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <ul className="divide-y rounded-xl border">
            {state.stageTimings.map((timing) => {
              const stage = exam.stages.find((item) => item.key === timing.stageKey);
              const seconds = timing.endedAt
                ? Math.round((Date.parse(timing.endedAt) - Date.parse(timing.startedAt)) / 1000)
                : null;
              return (
                <li key={timing.stageKey} className="flex justify-between gap-4 px-4 py-2">
                  <span>{stage?.title ?? timing.stageKey}</span>
                  <span className="tabular text-muted-foreground">
                    {seconds === null ? "—" : formatClock(seconds * 1000)}
                  </span>
                </li>
              );
            })}
          </ul>
          {outcome.report ? <ReportStatus report={outcome.report} sessionId={sessionId} /> : null}
          <p className="text-muted-foreground">{REPORT_DISCLAIMER}</p>
          <BackToCenter />
        </CardContent>
      </Card>
    </Shell>
  );
}

function ReportStatus({ report, sessionId }: { report: ReportState; sessionId: string }) {
  if (report.status === "writing") {
    return (
      <p role="status" className="flex items-center gap-2 text-muted-foreground">
        <Spinner /> Writing your feedback against the grid…
      </p>
    );
  }
  if (report.status === "failed") {
    return (
      <Alert variant="warning">
        <TriangleAlert aria-hidden />
        <AlertTitle>Your feedback couldn’t be written yet</AlertTitle>
        <AlertDescription>
          <p>{report.message}</p>
          <p>
            <Link className="underline underline-offset-4" href={`/reports/${sessionId}`}>
              Open the report page
            </Link>{" "}
            to try again.
          </p>
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <Button variant="brand" asChild>
      <Link href={`/reports/${sessionId}`}>
        <FileText /> View your feedback
      </Link>
    </Button>
  );
}
