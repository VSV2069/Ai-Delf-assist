"use client";

import { useEffect, useRef, useState } from "react";

import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import type { AvatarKind } from "@/lib/avatar/types";
import { usePrefersReducedMotion } from "@/lib/hooks/use-prefers-reduced-motion";

import { SimliAvatar } from "./simli-avatar";

export interface TeacherAvatarProps {
  sessionId: string;
  preferred: AvatarKind;
  /** The teacher's voice stream, for lip-sync. */
  stream: MediaStream | null;
  speaking: boolean;
  listening: boolean;
  /** Barge-in counter: increments when the teacher is interrupted. */
  interruptions: number;
  /** Reports the renderer actually in use (fallbacks included). */
  onKindChange?: (kind: AvatarKind) => void;
  /** True when the avatar plays the voice itself (mute the other playback). */
  onOwnsAudioChange?: (ownsAudio: boolean) => void;
}

/**
 * Picks and runs the teacher's face: Simli (when configured) or the built-in
 * photorealistic portrait (an AI-generated, fictional person) → 3D teacher →
 * illustration. Each failure falls back one step and is labelled honestly.
 */
export function TeacherAvatar(props: TeacherAvatarProps) {
  const [kind, setKind] = useState<AvatarKind>(props.preferred);
  const { onKindChange } = props;
  useEffect(() => {
    onKindChange?.(kind);
  }, [kind, onKindChange]);

  if (kind === "simli") {
    return (
      <SimliAvatar
        sessionId={props.sessionId}
        stream={props.stream}
        interruptions={props.interruptions}
        onOwnsAudioChange={props.onOwnsAudioChange}
        onUnavailable={() => setKind("three_d")}
      />
    );
  }
  if (kind === "portrait") {
    return <PortraitAvatar {...props} onUnavailable={() => setKind("three_d")} />;
  }
  if (kind === "three_d") {
    return <ThreeAvatar {...props} onUnavailable={() => setKind("illustrated")} />;
  }
  return <TeacherPortrait speaking={props.speaking} />;
}

function ThreeAvatar({
  stream,
  listening,
  onUnavailable,
}: Pick<TeacherAvatarProps, "stream" | "listening"> & { onUnavailable: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const teacherRef = useRef<import("@/lib/avatar/three-teacher").ThreeTeacher | null>(null);
  const streamRef = useRef(stream);
  const reducedMotion = usePrefersReducedMotion();
  const unavailableRef = useRef(onUnavailable);
  useEffect(() => {
    unavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    streamRef.current = stream;
    teacherRef.current?.setStream(stream);
  }, [stream]);

  useEffect(() => {
    teacherRef.current?.setListening(listening);
  }, [listening]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    // Three.js is loaded only for the classroom, only when this avatar is used.
    void import("@/lib/avatar/three-teacher")
      .then(({ ThreeTeacher }) => {
        if (disposed) return;
        const teacher = ThreeTeacher.create(container, {
          reducedMotion,
          onMouth: (openness) => {
            container.dataset.mouth = openness.toFixed(2);
          },
        });
        teacherRef.current = teacher;
        teacher.setStream(streamRef.current);
        container.dataset.ready = "true";
      })
      .catch(() => {
        // No WebGL (or the module failed to load): use the illustration.
        if (!disposed) unavailableRef.current();
      });
    return () => {
      disposed = true;
      teacherRef.current?.dispose();
      teacherRef.current = null;
      delete container.dataset.ready;
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      data-avatar="three_d"
      data-mouth="0.00"
      aria-hidden
      className="size-56 sm:size-64 lg:size-72"
    />
  );
}

function PortraitAvatar({
  stream,
  listening,
  onUnavailable,
}: Pick<TeacherAvatarProps, "stream" | "listening"> & { onUnavailable: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const teacherRef = useRef<import("@/lib/avatar/portrait-teacher").PortraitTeacher | null>(null);
  const streamRef = useRef(stream);
  const listeningRef = useRef(listening);
  const reducedMotion = usePrefersReducedMotion();
  const unavailableRef = useRef(onUnavailable);
  useEffect(() => {
    unavailableRef.current = onUnavailable;
  });

  useEffect(() => {
    streamRef.current = stream;
    teacherRef.current?.setStream(stream);
  }, [stream]);

  useEffect(() => {
    listeningRef.current = listening;
    teacherRef.current?.setListening(listening);
  }, [listening]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let created: import("@/lib/avatar/portrait-teacher").PortraitTeacher | null = null;
    // The renderer, the rig and the photo load only when this avatar is shown.
    void Promise.all([import("@/lib/avatar/portrait-teacher"), import("@/lib/avatar/teacher-rig")])
      .then(async ([{ PortraitTeacher }, { loadTeacherRig }]) => {
        const rig = await loadTeacherRig();
        if (disposed) return;
        created = await PortraitTeacher.create(container, rig, {
          reducedMotion,
          onMouth: (openness) => {
            container.dataset.mouth = openness.toFixed(2);
          },
        });
        if (disposed) {
          created.dispose();
          return;
        }
        teacherRef.current = created;
        created.setStream(streamRef.current);
        created.setListening(listeningRef.current);
        container.dataset.ready = "true";
      })
      .catch(() => {
        // No WebGL, or the portrait couldn't load: use the 3D teacher.
        if (!disposed) unavailableRef.current();
      });
    return () => {
      disposed = true;
      created?.dispose();
      teacherRef.current = null;
      delete container.dataset.ready;
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      data-avatar="portrait"
      data-mouth="0.00"
      aria-hidden
      className="aspect-square w-64 overflow-hidden rounded-[2rem] bg-[oklch(0.25_0.01_260)] shadow-floating ring-1 ring-border sm:w-72 lg:w-80"
    />
  );
}
