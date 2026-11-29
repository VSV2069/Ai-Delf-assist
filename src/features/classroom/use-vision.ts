"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  addSample,
  EMPTY_TALLY,
  summarize,
  VISION_SAMPLE_FPS,
  type VisionSummary,
  type VisionTally,
} from "@/ai/analysis/vision";

import { VISION_ASSETS, type VisionRequest, type VisionResponse } from "./vision-protocol";

export type VisionStatus =
  | { status: "off" }
  | { status: "loading" }
  | { status: "running"; samples: number }
  | { status: "unavailable"; message: string };

const UNAVAILABLE: Record<"model_missing" | "init_failed" | "unsupported", string> = {
  model_missing: "Camera observations aren’t available on this deployment (model file missing).",
  init_failed: "Camera observations couldn’t start on this device.",
  unsupported: "This browser can’t run camera observations.",
};

/**
 * On-device camera observations while the self-view is on and the learner
 * has opted in. Frames go to a local worker as ImageBitmaps (2 per second,
 * dropped while one is still being read); only geometric features come back
 * and are tallied here. Everything stops — worker terminated, frames
 * released — when switched off, when the camera goes off, on unmount and when
 * the route is hidden by <Activity>.
 */
export function useVisionAnalysis(
  stream: MediaStream | null,
  enabled: boolean,
  learnerSpeaking: () => boolean,
): { state: VisionStatus; summary: () => VisionSummary | null } {
  const [state, setState] = useState<VisionStatus>({ status: "off" });
  const tally = useRef<VisionTally>(EMPTY_TALLY);
  const speaking = useRef(learnerSpeaking);

  useEffect(() => {
    speaking.current = learnerSpeaking;
  });

  useEffect(() => {
    if (!enabled || !stream) return;
    if (typeof Worker === "undefined" || typeof createImageBitmap === "undefined") {
      queueMicrotask(() => setState({ status: "unavailable", message: UNAVAILABLE.unsupported }));
      return;
    }
    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    queueMicrotask(() => !stopped && setState({ status: "loading" }));

    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    void video.play().catch(() => {});

    const worker = new Worker(new URL("./vision.worker.ts", import.meta.url), { type: "module" });
    const send = (message: VisionRequest, transfer: Transferable[] = []) =>
      worker.postMessage(message, transfer);

    worker.onmessage = (event: MessageEvent<VisionResponse>) => {
      if (stopped) return;
      const message = event.data;
      if (message.type === "ready") {
        setState({ status: "running", samples: tally.current.samples });
        timer = setInterval(() => {
          if (busy || video.readyState < 2 || video.videoWidth === 0) return;
          busy = true;
          createImageBitmap(video).then(
            (bitmap) => {
              if (stopped) {
                bitmap.close();
                return;
              }
              send({ type: "frame", bitmap, timestamp: performance.now() }, [bitmap]);
            },
            () => {
              busy = false;
            },
          );
        }, 1000 / VISION_SAMPLE_FPS);
      } else if (message.type === "features") {
        busy = false;
        tally.current = addSample(tally.current, message.features, speaking.current());
        setState({ status: "running", samples: tally.current.samples });
      } else if (message.type === "error") {
        busy = false;
        if (message.code !== "frame_failed") {
          setState({ status: "unavailable", message: UNAVAILABLE[message.code] });
        }
      }
    };
    worker.onerror = () => {
      if (!stopped) setState({ status: "unavailable", message: UNAVAILABLE.init_failed });
    };
    send({
      type: "init",
      wasmBase: new URL(VISION_ASSETS.wasmBase, location.origin).href,
      modelUrl: new URL(VISION_ASSETS.modelUrl, location.origin).href,
    });

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      send({ type: "close" });
      worker.terminate();
      video.pause();
      video.srcObject = null;
      setState({ status: "off" });
    };
  }, [enabled, stream]);

  const summary = useCallback(() => summarize(tally.current), []);
  return { state, summary };
}
