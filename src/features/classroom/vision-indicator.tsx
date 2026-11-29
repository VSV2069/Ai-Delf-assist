"use client";

import { ScanFace } from "lucide-react";

import { Button } from "@/components/ui/button";

import type { VisionStatus } from "./use-vision";

/**
 * Always-visible state of on-device camera observations, with an instant
 * off switch. Shown only when the learner opted in and the camera is on.
 */
export function VisionIndicator({
  state,
  on,
  onToggle,
}: {
  state: VisionStatus;
  on: boolean;
  onToggle: () => void;
}) {
  const text = !on
    ? "Camera observations are off for this lesson."
    : state.status === "running"
      ? "Camera observations on — measured on this device only, never used for any score."
      : state.status === "loading"
        ? "Starting camera observations on this device…"
        : state.status === "unavailable"
          ? state.message
          : "Camera observations start when your camera is on.";
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 text-xs"
    >
      <span className="flex items-center gap-2 text-muted-foreground">
        <ScanFace
          className={on && state.status === "running" ? "size-4 text-brand" : "size-4"}
          aria-hidden
        />
        {text}
      </span>
      {state.status !== "unavailable" ? (
        <Button size="sm" variant="ghost" onClick={onToggle} aria-pressed={on}>
          {on ? "Turn off" : "Turn on"}
        </Button>
      ) : null}
    </div>
  );
}
