/**
 * Microphone access for the classroom. Audio goes only to the WebRTC
 * connection; nothing is recorded or uploaded by the app.
 */
export type MicrophoneErrorCode =
  "denied" | "not_found" | "in_use" | "insecure_context" | "unsupported" | "unknown";

export class MicrophoneError extends Error {
  readonly code: MicrophoneErrorCode;

  constructor(code: MicrophoneErrorCode) {
    super(`Microphone unavailable (${code})`);
    this.name = "MicrophoneError";
    this.code = code;
  }
}

export type MicrophonePermission = "granted" | "denied" | "prompt" | "unknown";

/** Echo cancellation matters: the teacher's voice must not be heard as the learner. */
export const MICROPHONE_CONSTRAINTS: MediaStreamConstraints = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  video: false,
};

/**
 * Maps getUserMedia failures (DOMException names per the Media Capture spec)
 * to a device-independent code; shared by the microphone and the camera.
 */
export function toMediaErrorCode(error: unknown): MicrophoneErrorCode {
  if (error instanceof MicrophoneError) return error.code;
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return "denied";
    case "NotFoundError":
    case "DevicesNotFoundError":
    case "OverconstrainedError":
      return "not_found";
    case "NotReadableError":
    case "TrackStartError":
    case "AbortError":
      return "in_use";
    case "SecurityError":
      return "insecure_context";
    case "TypeError":
      return "unsupported";
    default:
      return "unknown";
  }
}

export function toMicrophoneError(error: unknown): MicrophoneError {
  if (error instanceof MicrophoneError) return error;
  return new MicrophoneError(toMediaErrorCode(error));
}

export async function requestMicrophone(
  mediaDevices: Pick<MediaDevices, "getUserMedia"> | undefined = globalThis.navigator?.mediaDevices,
  isSecureContext: boolean = globalThis.isSecureContext ?? true,
): Promise<MediaStream> {
  if (!isSecureContext) throw new MicrophoneError("insecure_context");
  if (!mediaDevices?.getUserMedia) throw new MicrophoneError("unsupported");
  try {
    return await mediaDevices.getUserMedia(MICROPHONE_CONSTRAINTS);
  } catch (error) {
    throw toMicrophoneError(error);
  }
}

/**
 * Current permission without prompting. Not every browser supports querying
 * "microphone" (it may throw) — that is "unknown", not "denied".
 */
export async function queryMicrophonePermission(
  permissions: Pick<Permissions, "query"> | undefined = globalThis.navigator?.permissions,
): Promise<MicrophonePermission> {
  if (!permissions?.query) return "unknown";
  try {
    const status = await permissions.query({ name: "microphone" as PermissionName });
    return status.state === "granted" || status.state === "denied" || status.state === "prompt"
      ? status.state
      : "unknown";
  } catch {
    return "unknown";
  }
}

/** Stops every track so the browser's recording indicator turns off. */
export function stopMediaStream(stream: MediaStream | null | undefined): void {
  for (const track of stream?.getTracks() ?? []) track.stop();
}

export const MICROPHONE_ERROR_MESSAGES: Record<
  MicrophoneErrorCode,
  { title: string; help: string }
> = {
  denied: {
    title: "Microphone access is blocked",
    help: "Allow the microphone for this site in your browser’s address bar or site settings, then try again.",
  },
  not_found: {
    title: "No microphone found",
    help: "Connect a microphone or headset, check that it is enabled in your system settings, then try again.",
  },
  in_use: {
    title: "The microphone is busy",
    help: "Another app or tab may be using it. Close it (video calls, recorders) and try again.",
  },
  insecure_context: {
    title: "A secure connection is required",
    help: "Browsers only allow the microphone on secure (https) pages. Open the site over https.",
  },
  unsupported: {
    title: "This browser can’t use the microphone",
    help: "Use a recent version of Chrome, Edge, Firefox or Safari.",
  },
  unknown: {
    title: "The microphone could not be started",
    help: "Check your browser and system settings, then try again.",
  },
};
