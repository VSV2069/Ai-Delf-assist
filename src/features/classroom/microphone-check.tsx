"use client";

import { CheckCircle2, Mic, MicOff, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  MICROPHONE_ERROR_MESSAGES,
  queryMicrophonePermission,
  requestMicrophone,
  stopMediaStream,
  toMicrophoneError,
  type MicrophoneErrorCode,
  type MicrophonePermission,
} from "@/lib/realtime/microphone";

const TEST_DURATION_MS = 5000;
/** RMS level (0–100) above which we consider the learner was heard. */
const HEARD_THRESHOLD = 8;

type CheckState =
  | { step: "idle" }
  | { step: "requesting" }
  | { step: "listening"; level: number }
  | { step: "done"; heard: boolean }
  | { step: "error"; code: MicrophoneErrorCode };

const PERMISSION_LABEL: Record<MicrophonePermission | "checking", string> = {
  checking: "Checking…",
  granted: "Allowed",
  denied: "Blocked",
  prompt: "Not asked yet",
  unknown: "Asked when you start",
};

/** RMS of a time-domain buffer (128 = silence), scaled to 0–100. */
export function levelFromSamples(samples: Uint8Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (const sample of samples) {
    const centered = (sample - 128) / 128;
    sum += centered * centered;
  }
  return Math.min(100, Math.round(Math.sqrt(sum / samples.length) * 300));
}

/**
 * Pre-flight microphone test. Audio is analysed locally for a level meter
 * and never leaves the device; the stream is stopped when the test ends,
 * when the user leaves the page, or when the route is hidden.
 */
export function MicrophoneCheck() {
  const [permission, setPermission] = useState<MicrophonePermission | "checking">("checking");
  const [state, setState] = useState<CheckState>({ step: "idle" });
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let active = true;
    void queryMicrophonePermission().then((value) => {
      if (active) setPermission(value);
    });
    return () => {
      active = false;
      cleanupRef.current?.();
    };
  }, []);

  const stop = useCallback((heard?: boolean) => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    setState(heard === undefined ? { step: "idle" } : { step: "done", heard });
  }, []);

  const start = async () => {
    cleanupRef.current?.();
    setState({ step: "requesting" });
    let stream: MediaStream;
    try {
      stream = await requestMicrophone();
    } catch (error) {
      const { code } = toMicrophoneError(error);
      setState({ step: "error", code });
      if (code === "denied") setPermission("denied");
      return;
    }
    setPermission("granted");

    const AudioContextClass = globalThis.AudioContext;
    let context: AudioContext | null = null;
    let frame = 0;
    let maxLevel = 0;
    const timer = setTimeout(() => stop(maxLevel >= HEARD_THRESHOLD), TEST_DURATION_MS);
    cleanupRef.current = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      void context?.close();
      stopMediaStream(stream);
    };

    if (!AudioContextClass) {
      // No Web Audio: access works, but we can't show a level.
      setState({ step: "listening", level: 0 });
      return;
    }
    context = new AudioContextClass();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      const level = levelFromSamples(samples);
      maxLevel = Math.max(maxLevel, level);
      setState({ step: "listening", level });
      frame = requestAnimationFrame(tick);
    };
    tick();
  };

  const error = state.step === "error" ? MICROPHONE_ERROR_MESSAGES[state.code] : null;

  return (
    <Card id="microphone">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Microphone check</CardTitle>
          <Badge variant={permission === "denied" ? "destructive" : "secondary"}>
            Permission: {PERMISSION_LABEL[permission]}
          </Badge>
        </div>
        <CardDescription>
          Make sure your teacher will hear you. Speak for a few seconds after starting the test.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            {state.step === "listening" ? (
              <Mic className="size-4 text-brand" aria-hidden />
            ) : (
              <MicOff className="size-4 text-muted-foreground" aria-hidden />
            )}
            <span id="microphone-level-label">
              {state.step === "listening" ? "Listening… say « Bonjour ! »" : "Microphone level"}
            </span>
          </div>
          <Progress
            aria-labelledby="microphone-level-label"
            value={state.step === "listening" ? state.level : 0}
            indicatorClassName="duration-75"
          />
        </div>

        <div aria-live="polite" className="space-y-3">
          {state.step === "done" &&
            (state.heard ? (
              <Alert variant="success">
                <CheckCircle2 aria-hidden />
                <AlertTitle>We can hear you</AlertTitle>
                <AlertDescription>Your microphone is ready for the classroom.</AlertDescription>
              </Alert>
            ) : (
              <Alert variant="warning">
                <MicOff aria-hidden />
                <AlertTitle>We couldn’t hear anything</AlertTitle>
                <AlertDescription>
                  Check that the right microphone is selected in your system settings and that it
                  isn’t muted, then test again.
                </AlertDescription>
              </Alert>
            ))}
          {error && (
            <Alert variant="destructive">
              <MicOff aria-hidden />
              <AlertTitle>{error.title}</AlertTitle>
              <AlertDescription>{error.help}</AlertDescription>
            </Alert>
          )}
        </div>

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          This test runs only on your device and records nothing. In a lesson, your voice is
          streamed live to the AI teacher and is not stored as audio.
        </p>
      </CardContent>
      <CardFooter className="gap-3">
        {state.step === "listening" ? (
          <Button variant="outline" onClick={() => stop()}>
            Stop test
          </Button>
        ) : (
          <Button onClick={start} loading={state.step === "requesting"}>
            {state.step === "done" || state.step === "error" ? "Test again" : "Test microphone"}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
