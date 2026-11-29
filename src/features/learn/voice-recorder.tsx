"use client";

import { Circle, Mic, Square, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  MICROPHONE_ERROR_MESSAGES,
  requestMicrophone,
  stopMediaStream,
  toMicrophoneError,
} from "@/lib/realtime/microphone";

/** Longest recording (the microphone stops automatically). */
const MAX_MS = 20_000;

/**
 * Record yourself and listen back — entirely on this device. The recording
 * lives only in memory: never uploaded, never stored, gone when you leave the
 * page. The microphone is released as soon as recording stops.
 */
export function VoiceRecorder() {
  const [state, setState] = useState<"idle" | "recording">("idle");
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stopMediaStream(stream.current);
    },
    [],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  const start = async () => {
    setError(null);
    if (typeof MediaRecorder === "undefined") {
      setError("This browser can’t record audio.");
      return;
    }
    try {
      const mic = await requestMicrophone();
      stream.current = mic;
      const chunks: Blob[] = [];
      const media = new MediaRecorder(mic);
      recorder.current = media;
      media.ondataavailable = (event) => event.data.size > 0 && chunks.push(event.data);
      media.onstop = () => {
        stopMediaStream(stream.current);
        stream.current = null;
        setState("idle");
        setUrl(URL.createObjectURL(new Blob(chunks, { type: media.mimeType || "audio/webm" })));
      };
      media.start();
      setState("recording");
      timer.current = setTimeout(stop, MAX_MS);
    } catch (cause) {
      stopMediaStream(stream.current);
      stream.current = null;
      setError(MICROPHONE_ERROR_MESSAGES[toMicrophoneError(cause).code].title);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Mic className="size-4 text-brand" aria-hidden />
        <span className="font-medium">Record yourself</span>
        <span className="text-xs text-muted-foreground">
          Stays on this device — never uploaded or saved.
        </span>
      </div>
      {error ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {state === "recording" ? (
          <Button variant="destructive" onClick={stop}>
            <Square /> Stop recording
          </Button>
        ) : (
          <Button variant="outline" onClick={start}>
            <Circle className="text-destructive" /> {url ? "Record again" : "Start recording"}
          </Button>
        )}
        {state === "recording" ? (
          <span role="status" className="text-sm text-muted-foreground">
            Recording… (up to {MAX_MS / 1000} s)
          </span>
        ) : null}
      </div>
      {url && state === "idle" ? (
        <audio controls src={url} className="w-full" aria-label="Your recording" />
      ) : null}
    </div>
  );
}
