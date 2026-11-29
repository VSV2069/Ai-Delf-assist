import { toMediaErrorCode, type MicrophoneErrorCode } from "@/lib/realtime/microphone";

/**
 * Optional camera self-view. The video stays in the browser: it is never
 * added to the realtime connection, never uploaded and never recorded.
 */
export type CameraErrorCode = MicrophoneErrorCode;

export const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
};

export class CameraError extends Error {
  readonly code: CameraErrorCode;

  constructor(code: CameraErrorCode) {
    super(`Camera unavailable (${code})`);
    this.name = "CameraError";
    this.code = code;
  }
}

export async function requestCamera(
  mediaDevices: Pick<MediaDevices, "getUserMedia"> | undefined = globalThis.navigator?.mediaDevices,
  isSecureContext: boolean = globalThis.isSecureContext ?? true,
): Promise<MediaStream> {
  if (!isSecureContext) throw new CameraError("insecure_context");
  if (!mediaDevices?.getUserMedia) throw new CameraError("unsupported");
  try {
    return await mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
  } catch (error) {
    throw new CameraError(toMediaErrorCode(error));
  }
}

export const CAMERA_ERROR_MESSAGES: Record<CameraErrorCode, string> = {
  denied:
    "Camera access is blocked. Allow it in your browser’s site settings — your voice lesson continues either way.",
  not_found: "No camera found. Your voice lesson continues without video.",
  in_use: "The camera is used by another app. Close it and try again — your lesson continues.",
  insecure_context: "The camera needs a secure (https) page.",
  unsupported: "This browser can’t use the camera here.",
  unknown: "The camera could not be started. Your voice lesson continues.",
};
