import type { FrameFeatures } from "@/ai/analysis/vision";

/** Messages between the classroom and the on-device vision worker. No images ever come back. */
export type VisionRequest =
  | { type: "init"; wasmBase: string; modelUrl: string }
  | { type: "frame"; bitmap: ImageBitmap; timestamp: number }
  | { type: "close" };

export type VisionResponse =
  | { type: "ready" }
  | { type: "features"; features: FrameFeatures }
  | { type: "error"; code: "model_missing" | "init_failed" | "frame_failed" };

/** Served from our own origin by scripts/vendor-mediapipe.mjs. */
export const VISION_ASSETS = {
  wasmBase: "/vendor/mediapipe/wasm",
  modelUrl: "/vendor/mediapipe/face_landmarker.task",
} as const;
