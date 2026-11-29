"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { CameraError, requestCamera, type CameraErrorCode } from "@/lib/media/camera";
import { stopMediaStream } from "@/lib/realtime/microphone";

export type CameraState =
  | { status: "off" }
  | { status: "starting" }
  | { status: "on"; stream: MediaStream }
  | { status: "error"; code: CameraErrorCode };

/**
 * Local camera self-view. The stream never leaves the browser. It is stopped
 * when switched off, when the component unmounts and when the route is
 * hidden by <Activity> (effect cleanup), so the camera light always goes off.
 */
export function useCamera(request: () => Promise<MediaStream> = requestCamera) {
  const [state, setState] = useState<CameraState>({ status: "off" });
  const streamRef = useRef<MediaStream | null>(null);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setState({ status: "off" });
  }, []);

  const start = useCallback(async () => {
    setState({ status: "starting" });
    try {
      const stream = await request();
      // Unmounted or hidden while the permission prompt was open: release it.
      if (!activeRef.current) {
        stopMediaStream(stream);
        return;
      }
      streamRef.current = stream;
      setState({ status: "on", stream });
    } catch (error) {
      if (!activeRef.current) return;
      setState({
        status: "error",
        code: error instanceof CameraError ? error.code : "unknown",
      });
    }
  }, [request]);

  const toggle = useCallback(() => {
    if (streamRef.current) stop();
    else void start();
  }, [start, stop]);

  return { state, start, stop, toggle };
}
