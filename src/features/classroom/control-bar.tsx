"use client";

import {
  CircleStop,
  Hand,
  Keyboard,
  Lightbulb,
  Mic,
  MicOff,
  Repeat,
  Snail,
  Subtitles,
  Video,
  VideoOff,
} from "lucide-react";
import type * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";

import type { Shortcut } from "./use-classroom-shortcuts";

function ControlButton({
  label,
  shortcut,
  icon,
  className,
  ...props
}: React.ComponentProps<typeof Button> & {
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
}) {
  return (
    <Button
      size="lg"
      aria-label={label}
      aria-keyshortcuts={shortcut?.toUpperCase()}
      title={shortcut ? `${label} (${shortcut.toUpperCase()})` : label}
      className={cn("min-w-11 px-3 sm:px-4", className)}
      {...props}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}

export interface ControlBarProps {
  muted: boolean;
  cameraOn: boolean;
  cameraStarting: boolean;
  subtitlesOn: boolean;
  teacherSpeaking: boolean;
  canExplain: boolean;
  slowerDisabled: boolean;
  shortcuts: readonly Shortcut[];
  helpOpen: boolean;
  onHelpOpenChange: (open: boolean) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleSubtitles: () => void;
  onRepeat: () => void;
  onSlower: () => void;
  onExplain: () => void;
  onInterrupt: () => void;
  onEnd: () => void;
}

export function ControlBar(props: ControlBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Lesson controls"
      className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:rounded-2xl lg:border lg:bg-card"
    >
      <ControlButton
        label={props.muted ? "Unmute" : "Mute"}
        shortcut="m"
        aria-pressed={props.muted}
        variant={props.muted ? "secondary" : "outline"}
        icon={props.muted ? <MicOff /> : <Mic />}
        onClick={props.onToggleMute}
      />
      <ControlButton
        label={props.cameraOn ? "Camera off" : "Camera"}
        shortcut="c"
        aria-pressed={props.cameraOn}
        variant="outline"
        loading={props.cameraStarting}
        icon={props.cameraOn ? <VideoOff /> : <Video />}
        onClick={props.onToggleCamera}
      />
      <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
      <ControlButton
        label="Repeat"
        shortcut="r"
        variant="secondary"
        icon={<Repeat />}
        onClick={props.onRepeat}
      />
      <ControlButton
        label="Slower"
        shortcut="s"
        variant="secondary"
        icon={<Snail />}
        disabled={props.slowerDisabled}
        onClick={props.onSlower}
      />
      {props.canExplain ? (
        <ControlButton
          label="Explain"
          shortcut="e"
          variant="secondary"
          icon={<Lightbulb />}
          onClick={props.onExplain}
        />
      ) : null}
      {props.teacherSpeaking ? (
        <ControlButton
          label="Interrupt"
          shortcut="i"
          variant="outline"
          icon={<Hand />}
          onClick={props.onInterrupt}
        />
      ) : null}
      <ControlButton
        label="Subtitles"
        shortcut="t"
        aria-pressed={props.subtitlesOn}
        variant="outline"
        icon={<Subtitles />}
        onClick={props.onToggleSubtitles}
      />
      <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
      <Dialog open={props.helpOpen} onOpenChange={props.onHelpOpenChange}>
        <DialogTrigger asChild>
          <Button
            size="lg"
            variant="ghost"
            className="hidden min-w-11 px-3 lg:inline-flex"
            aria-label="Keyboard shortcuts"
            aria-keyshortcuts="?"
          >
            <Keyboard />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogDescription>
              Single keys work anywhere in the classroom except in text fields.
            </DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {props.shortcuts.map((shortcut) => (
              <div key={shortcut.key} className="contents">
                <dt>
                  <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {shortcut.key.toUpperCase()}
                  </kbd>
                </dt>
                <dd>{shortcut.label}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
      <ControlButton
        label="End lesson"
        variant="destructive"
        icon={<CircleStop />}
        onClick={props.onEnd}
      />
    </div>
  );
}
