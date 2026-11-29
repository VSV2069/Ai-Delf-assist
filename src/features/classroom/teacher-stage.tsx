"use client";

import { Mic, Video, WifiOff } from "lucide-react";
import { useEffect, useRef } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import type { ClassroomSnapshot } from "@/lib/realtime/session-controller";
import { cn } from "@/lib/utils/cn";

function SelfView({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.srcObject = stream;
    return () => {
      video.srcObject = null;
    };
  }, [stream]);
  return (
    <video
      ref={ref}
      muted
      autoPlay
      playsInline
      aria-label="Your camera preview, visible only to you"
      className="size-full -scale-x-100 object-cover"
    />
  );
}

/** The teacher's most recent words, for on-stage subtitles. */
export function currentCaption(snapshot: ClassroomSnapshot): string | null {
  const last = [...snapshot.transcript.turns].reverse().find((turn) => turn.role === "teacher");
  return last?.text.trim() ? last.text.trim() : null;
}

export function TeacherStage({
  snapshot,
  teacherName,
  showSubtitles,
  cameraStream,
  warning,
}: {
  snapshot: ClassroomSnapshot;
  teacherName: string;
  showSubtitles: boolean;
  cameraStream: MediaStream | null;
  warning: string | null;
}) {
  const { transcript, muted } = snapshot;
  const activity = transcript.learnerSpeaking
    ? "Listening to you…"
    : transcript.teacherSpeaking
      ? `${teacherName} is speaking`
      : muted
        ? "Your microphone is muted"
        : "Your turn — take your time";
  const caption = showSubtitles ? currentCaption(snapshot) : null;

  return (
    <section
      aria-label="Classroom stage"
      className="relative flex min-h-[22rem] flex-col items-center justify-center gap-5 overflow-hidden rounded-3xl border bg-[radial-gradient(120%_90%_at_50%_0%,var(--brand-soft)_0%,var(--card)_60%)] px-6 pt-10 pb-24 lg:min-h-[30rem]"
    >
      <div className="absolute top-4 left-4 flex flex-wrap gap-2">
        {cameraStream ? (
          <Badge variant="outline" className="gap-1.5 bg-card/90" role="status">
            <span className="size-2 rounded-full bg-destructive" aria-hidden />
            <Video aria-hidden /> Camera on · only you see it
          </Badge>
        ) : null}
      </div>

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
          {teacherName} <span className="text-muted-foreground">· AI teacher</span>
        </p>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="outline" tabIndex={0}>
              Illustrated teacher
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            No video avatar is configured. {teacherName} is an AI voice, not a real person.
          </TooltipContent>
        </Tooltip>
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

      {caption ? (
        // Decorative duplicate of the transcript log (which is what screen readers announce).
        <p
          aria-hidden
          lang="fr"
          data-testid="subtitles"
          className={cn(
            "absolute inset-x-4 bottom-4 mx-auto max-w-xl rounded-xl bg-foreground/80 px-4 py-2 text-center text-sm leading-relaxed text-background transition-opacity sm:text-base",
            cameraStream && "sm:right-48",
            !transcript.teacherSpeaking && "opacity-70",
          )}
        >
          {caption}
        </p>
      ) : null}

      {cameraStream ? (
        <div className="absolute top-4 right-4 aspect-[4/3] w-24 overflow-hidden rounded-xl bg-muted shadow-floating ring-1 ring-border sm:top-auto sm:bottom-4 sm:w-40">
          <SelfView stream={cameraStream} />
        </div>
      ) : null}
    </section>
  );
}
