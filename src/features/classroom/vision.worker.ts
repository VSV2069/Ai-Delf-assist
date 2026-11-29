import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

import { frameFeatures } from "@/ai/analysis/vision";
import { restrictToOrigin } from "@/lib/media/same-origin-guard";

import type { VisionRequest, VisionResponse } from "./vision-protocol";

/**
 * On-device face landmarks (MediaPipe Face Landmarker, CPU, in this worker).
 * Receives frames as ImageBitmaps, returns only geometric features — never
 * pixels, landmarks or images. Nothing is sent over the network except the
 * one-time download of the model and Wasm from our own origin.
 */
const scope = self as unknown as {
  postMessage(message: VisionResponse): void;
  onmessage: ((event: MessageEvent<VisionRequest>) => void) | null;
  close(): void;
};

// Before anything else: this worker may only fetch from our own origin
// (MediaPipe would otherwise send usage logs to a Google endpoint).
restrictToOrigin(self as unknown as Parameters<typeof restrictToOrigin>[0], self.location.origin);

let landmarker: FaceLandmarker | null = null;

const reply = (message: VisionResponse) => scope.postMessage(message);

scope.onmessage = async (event) => {
  const message = event.data;
  switch (message.type) {
    case "init": {
      try {
        const model = await fetch(message.modelUrl, { method: "HEAD" });
        if (!model.ok) return reply({ type: "error", code: "model_missing" });
        // The bundler may run this as a classic worker (importScripts) or a module
        // worker; MediaPipe's Wasm loader comes in a matching build for each.
        const moduleWorker =
          typeof (self as { importScripts?: unknown }).importScripts !== "function";
        const fileset = await FilesetResolver.forVisionTasks(message.wasmBase, moduleWorker);
        landmarker = await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: message.modelUrl, delegate: "CPU" },
          runningMode: "VIDEO",
          numFaces: 1,
          // Geometry only: no expression blendshapes, no transformation matrices.
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
        reply({ type: "ready" });
      } catch {
        reply({ type: "error", code: "init_failed" });
      }
      return;
    }
    case "frame": {
      try {
        if (!landmarker) return;
        const result = landmarker.detectForVideo(message.bitmap, message.timestamp);
        reply({ type: "features", features: frameFeatures(result.faceLandmarks[0]) });
      } catch {
        reply({ type: "error", code: "frame_failed" });
      } finally {
        message.bitmap.close();
      }
      return;
    }
    case "close": {
      landmarker?.close();
      landmarker = null;
      scope.close();
    }
  }
};
