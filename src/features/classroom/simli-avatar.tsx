"use client";

import { useEffect, useRef, useState } from "react";
// Type-only: the SDK itself is loaded lazily below. Calls are checked against its types.
import type { SimliClient } from "simli-client";

import { TeacherPortrait } from "@/components/teacher/teacher-portrait";

const START_TIMEOUT_MS = 20_000;

interface SimliSessionResponse {
  avatar: { sessionToken: string; iceServers: RTCIceServer[] | null };
}

/**
 * Realistic video avatar through the official `simli-client` SDK (loaded only
 * when Simli is configured). The OpenAI voice track is streamed to Simli,
 * which returns a lip-synced face with its own audio — so our playback is
 * muted while Simli is live. Any failure falls back to the animated teacher.
 */
export function SimliAvatar({
  sessionId,
  stream,
  interruptions,
  onOwnsAudioChange,
  onUnavailable,
}: {
  sessionId: string;
  stream: MediaStream | null;
  interruptions: number;
  onOwnsAudioChange?: (owns: boolean) => void;
  onUnavailable: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const clientRef = useRef<SimliClient | null>(null);
  const listenedTrack = useRef<string | null>(null);
  const callbacks = useRef({ onOwnsAudioChange, onUnavailable });
  const [live, setLive] = useState(false);
  useEffect(() => {
    callbacks.current = { onOwnsAudioChange, onUnavailable };
  });

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio) return;
    let disposed = false;
    let failed = false;
    const fail = () => {
      if (disposed || failed) return;
      failed = true;
      callbacks.current.onOwnsAudioChange?.(false);
      void clientRef.current?.stop().catch(() => {});
      clientRef.current = null;
      callbacks.current.onUnavailable();
    };
    const timer = setTimeout(fail, START_TIMEOUT_MS);

    void (async () => {
      try {
        const response = await fetch("/api/avatar/session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        if (!response.ok) throw new Error(`avatar session ${response.status}`);
        const { avatar } = (await response.json()) as SimliSessionResponse;
        const sdk = await import("simli-client");
        if (disposed) return;
        const client = new sdk.SimliClient(
          avatar.sessionToken,
          video,
          audio,
          avatar.iceServers,
          sdk.LogLevel.ERROR,
          "livekit",
        );
        clientRef.current = client;
        client.on("start", () => {
          if (disposed) return;
          clearTimeout(timer);
          setLive(true);
          callbacks.current.onOwnsAudioChange?.(true);
        });
        client.on("error", () => fail());
        client.on("startup_error", () => fail());
        await client.start();
      } catch {
        fail();
      }
    })();

    return () => {
      disposed = true;
      clearTimeout(timer);
      callbacks.current.onOwnsAudioChange?.(false);
      void clientRef.current?.stop().catch(() => {});
      clientRef.current = null;
      listenedTrack.current = null;
    };
  }, [sessionId]);

  // Stream the teacher's voice to Simli once it is live.
  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    if (!live || !track || listenedTrack.current === track.id) return;
    listenedTrack.current = track.id;
    clientRef.current?.listenToMediastreamTrack(track);
  }, [live, stream]);

  // Barge-in: drop audio Simli has buffered but not yet spoken.
  useEffect(() => {
    if (interruptions > 0) clientRef.current?.ClearBuffer();
  }, [interruptions]);

  return (
    <div
      data-avatar="simli"
      data-live={live}
      className="relative size-56 overflow-hidden rounded-3xl bg-muted shadow-floating sm:size-64 lg:size-72"
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="AI video avatar of your teacher"
        className="size-full object-cover"
      />
      <audio ref={audioRef} autoPlay />
      {!live ? (
        <div className="absolute inset-0 flex items-center justify-center bg-card">
          <TeacherPortrait size="md" />
        </div>
      ) : null}
    </div>
  );
}
