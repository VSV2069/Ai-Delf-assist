"use client";

import { MessageSquareText, Sparkles, VideoOff } from "lucide-react";
import { useRef, useState, useEffect } from "react";

import type { Expression } from "@/ai/analysis/expressions";
import { MIN_SPEECH_SPEED } from "@/ai/conversation/controls";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CAMERA_ERROR_MESSAGES } from "@/lib/media/camera";
import type { AvatarKind } from "@/lib/avatar/types";
import type { ClassroomSnapshot } from "@/lib/realtime/session-controller";
import type { TranscriptSyncStatus } from "@/lib/realtime/transcript-sync";

import { AssistantPanel } from "./assistant-panel";
import { ControlBar } from "./control-bar";
import { TeacherStage } from "./teacher-stage";
import { TranscriptPanel } from "./transcript-panel";
import { useCamera } from "./use-camera";
import { useClassroomShortcuts, type Shortcut } from "./use-classroom-shortcuts";
import { useLiveNotes } from "./use-live-notes";
import { useVisionAnalysis } from "./use-vision";
import { VisionIndicator } from "./vision-indicator";
import { PRONUNCIATION_PURPOSE } from "@/ai/analysis/pronunciation";
import type { VisionSummary } from "@/ai/analysis/vision";

export type TeacherControl = "repeat_question" | "slow_down" | "explain";
type PanelTab = "transcript" | "assistant";

const SWIPE_DISTANCE = 60;

export interface LiveClassroomProps {
  sessionId: string;
  avatar: AvatarKind;
  snapshot: ClassroomSnapshot;
  teacherName: string;
  syncLabel: string;
  syncStatus: TranscriptSyncStatus;
  warning: string | null;
  expressions: readonly Expression[];
  subtitlesDefault: boolean;
  canExplain: boolean;
  /** Live notes after each turn (lessons only, never exams). */
  liveNotes: boolean;
  /** Pronunciation impressions on request (lessons only, never exams). */
  onPronunciationCheck?: () => void;
  /** The learner opted in to on-device camera observations. */
  cameraAnalysis?: boolean;
  /** Receives the summary reader, so the lesson end can store it (with consent). */
  onVisionReader?: (read: () => VisionSummary | null) => void;
  onToggleMute: () => void;
  onInterrupt: () => void;
  onControl: (control: TeacherControl) => void;
  onEnd: () => void;
  /** The avatar plays the voice itself (Simli): mute the other playback. */
  onAvatarOwnsAudio?: (owns: boolean) => void;
}

/**
 * Live classroom: teacher stage (left), transcript + learning assistant
 * (right, swipeable tabs on phones), control bar (bottom). The camera is a
 * local self-view only and can be switched off at any time; voice continues.
 */
export function LiveClassroom(props: LiveClassroomProps) {
  const { snapshot } = props;
  const camera = useCamera();
  const live = useLiveNotes(props.sessionId, snapshot.transcript.turns, props.liveNotes);
  const [visionOn, setVisionOn] = useState(true);
  const cameraStream = camera.state.status === "on" ? camera.state.stream : null;
  const vision = useVisionAnalysis(
    cameraStream,
    Boolean(props.cameraAnalysis) && visionOn,
    () => snapshot.transcript.learnerSpeaking,
  );
  const { onVisionReader } = props;
  useEffect(() => {
    onVisionReader?.(vision.summary);
  }, [onVisionReader, vision.summary]);
  const [tab, setTab] = useState<PanelTab>("transcript");
  const [subtitles, setSubtitles] = useState(props.subtitlesDefault);
  const [helpOpen, setHelpOpen] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const teacherSpeaking = snapshot.transcript.teacherSpeaking;
  const slowerDisabled = (snapshot.speechSpeed ?? 1) <= MIN_SPEECH_SPEED;

  const shortcuts: Shortcut[] = [
    {
      key: "m",
      label: snapshot.muted ? "Unmute microphone" : "Mute microphone",
      run: props.onToggleMute,
    },
    { key: "c", label: "Camera on / off", run: camera.toggle },
    {
      key: "r",
      label: "Ask to repeat the question",
      run: () => props.onControl("repeat_question"),
    },
    {
      key: "s",
      label: "Ask to speak more slowly",
      run: () => !slowerDisabled && props.onControl("slow_down"),
    },
    ...(props.canExplain
      ? [{ key: "e", label: "Ask for an explanation", run: () => props.onControl("explain") }]
      : []),
    { key: "i", label: "Interrupt the teacher", run: () => teacherSpeaking && props.onInterrupt() },
    { key: "t", label: "Subtitles on / off", run: () => setSubtitles((value) => !value) },
    { key: "?", label: "Show these shortcuts", run: () => setHelpOpen(true) },
  ];
  useClassroomShortcuts(shortcuts, !helpOpen);

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "touch") return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dy) > Math.abs(dx)) return;
    setTab(dx < 0 ? "assistant" : "transcript");
  };

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <TeacherStage
            sessionId={props.sessionId}
            avatar={props.avatar}
            onAvatarOwnsAudio={props.onAvatarOwnsAudio}
            snapshot={snapshot}
            teacherName={props.teacherName}
            showSubtitles={subtitles}
            cameraStream={cameraStream}
            warning={props.warning}
          />
          {props.cameraAnalysis && cameraStream ? (
            <VisionIndicator
              state={vision.state}
              on={visionOn}
              onToggle={() => setVisionOn((value) => !value)}
            />
          ) : null}
          {camera.state.status === "error" ? (
            <Alert variant="warning">
              <VideoOff aria-hidden />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>{CAMERA_ERROR_MESSAGES[camera.state.code]}</span>
                <Button size="sm" variant="ghost" onClick={camera.stop}>
                  Dismiss
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as PanelTab)}
          className="min-h-80 rounded-3xl border bg-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="transcript">
                <MessageSquareText /> Transcript
              </TabsTrigger>
              <TabsTrigger value="assistant">
                <Sparkles /> Assistant
                {live.notes.length > 0 ? (
                  <span className="tabular rounded-full bg-brand-soft px-1.5 text-xs text-brand-soft-foreground">
                    {live.notes.length}
                    <span className="sr-only"> live notes</span>
                  </span>
                ) : null}
              </TabsTrigger>
            </TabsList>
            <span className="text-xs text-muted-foreground">{props.syncLabel}</span>
          </div>
          <div
            className="flex-1 touch-pan-y"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipeStart.current = null)}
          >
            {/* Kept mounted so the transcript log keeps updating while hidden. */}
            <TabsContent value="transcript" forceMount className="data-[state=inactive]:hidden">
              <TranscriptPanel
                turns={snapshot.transcript.turns}
                teacherName={props.teacherName}
                className="max-h-[55dvh] p-5 lg:max-h-[min(60dvh,36rem)]"
              />
            </TabsContent>
            <TabsContent
              value="assistant"
              className="max-h-[55dvh] overflow-y-auto p-5 lg:max-h-[min(60dvh,36rem)]"
            >
              <AssistantPanel
                turns={snapshot.transcript.turns}
                pauses={snapshot.pause.metrics}
                expressions={props.expressions}
                live={props.liveNotes ? live : null}
                pronunciation={
                  props.onPronunciationCheck
                    ? {
                        state: snapshot.outOfBand[PRONUNCIATION_PURPOSE],
                        canRequest:
                          !snapshot.transcript.activeResponseId &&
                          !snapshot.transcript.teacherSpeaking,
                        request: props.onPronunciationCheck,
                      }
                    : null
                }
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>

      <ControlBar
        muted={snapshot.muted}
        cameraOn={camera.state.status === "on"}
        cameraStarting={camera.state.status === "starting"}
        subtitlesOn={subtitles}
        teacherSpeaking={teacherSpeaking}
        canExplain={props.canExplain}
        slowerDisabled={slowerDisabled}
        shortcuts={shortcuts}
        helpOpen={helpOpen}
        onHelpOpenChange={setHelpOpen}
        onToggleMute={props.onToggleMute}
        onToggleCamera={camera.toggle}
        onToggleSubtitles={() => setSubtitles((value) => !value)}
        onRepeat={() => props.onControl("repeat_question")}
        onSlower={() => props.onControl("slow_down")}
        onExplain={() => props.onControl("explain")}
        onInterrupt={props.onInterrupt}
        onEnd={() => {
          camera.stop();
          props.onEnd();
        }}
      />
    </div>
  );
}
