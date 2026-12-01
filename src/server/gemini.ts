import "server-only";

import { ApiError as GeminiApiError, GoogleGenAI } from "@google/genai";

import { GEMINI_LIVE_API_VERSION } from "@/lib/realtime/gemini-protocol";
import { isWav, pcm16ToWav } from "@/lib/realtime/pcm";

import { ApiError } from "./http";

/**
 * The official Gemini SDK client (server-side only: the permanent key never
 * reaches the browser). `baseUrl` is for the E2E stand-in only.
 */
export function geminiClient(
  apiKey: string,
  options: { baseUrl?: string; timeoutMs?: number; retries?: number } = {},
): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: GEMINI_LIVE_API_VERSION,
      timeout: options.timeoutMs ?? 30_000,
      ...(options.baseUrl ? { baseUrl: options.baseUrl } : {}),
      // "Model overloaded" (503) and quota bursts (429) are common on the free
      // tier and usually pass within seconds (SDK HttpRetryOptions).
      ...(options.retries
        ? {
            retryOptions: {
              attempts: options.retries + 1,
              initialDelay: 2,
              maxDelay: 12,
              httpStatusCodes: RETRYABLE_STATUSES,
            },
          }
        : {}),
    },
  });
}

/** Statuses worth retrying (and, for reports, trying the fallback model on). */
export const RETRYABLE_STATUSES = [429, 500, 503, 504];

export function isRetryableGeminiError(error: unknown): boolean {
  return error instanceof GeminiApiError && RETRYABLE_STATUSES.includes(error.status);
}

type Scope = "realtime" | "evaluation" | "audio";

const SERVICE: Record<Scope, string> = {
  realtime: "voice service",
  evaluation: "AI feedback service",
  audio: "audio service",
};

const FALLBACK: Record<Scope, string> = {
  realtime: "The voice service could not start a session.",
  evaluation: "Your feedback could not be generated. Please try again.",
  audio: "The audio document could not be prepared. Please try again.",
};

/** Maps Gemini SDK failures to user-safe errors; logs only the status, never bodies. */
export function toGeminiProviderError(error: unknown, scope: Scope = "realtime"): ApiError {
  const service = SERVICE[scope];
  if (error instanceof GeminiApiError) {
    console.error(`[${scope}] gemini error (status=${error.status})`);
    if (error.status === 429) {
      return new ApiError("RATE_LIMITED", `The ${service} is busy. Please try again shortly.`, {
        headers: { "retry-after": "30" },
        details: { retryAfterSeconds: 30 },
      });
    }
    if (error.status === 401 || error.status === 403) {
      return new ApiError("NOT_CONFIGURED", `The ${service} is not configured correctly.`);
    }
    return new ApiError("PROVIDER_ERROR", FALLBACK[scope]);
  }
  if (error instanceof TypeError || (error instanceof Error && error.name === "AbortError")) {
    console.error(`[${scope}] gemini unreachable`);
    return new ApiError(
      "PROVIDER_ERROR",
      `The ${service} is unreachable right now. Please try again.`,
    );
  }
  console.error(`[${scope}] unexpected gemini failure`);
  return new ApiError("PROVIDER_ERROR", FALLBACK[scope]);
}

/**
 * Gemini text-to-speech (docs "Text-to-speech generation", read 2026-12-01):
 * `interactions.create` with the verbatim script, a `speech_metadata` style
 * and a prebuilt voice; `store: false` so the request isn't kept for later
 * retrieval. Raw PCM is wrapped as WAV for the browser's audio element.
 */
export function geminiSynthesizer(gemini: { apiKey: string; baseUrl?: string }): (request: {
  model: string;
  voice: string;
  input: string;
  instructions: string;
}) => Promise<{
  audio: ArrayBuffer;
  contentType: string;
}> {
  const client = geminiClient(gemini.apiKey, { baseUrl: gemini.baseUrl, timeoutMs: 90_000 });
  return async ({ model, voice, input, instructions }) => {
    const interaction = await client.interactions.create({
      model,
      store: false,
      input: [
        {
          type: "user_input",
          content: [
            {
              type: "text",
              text: input,
              annotations: [{ type: "speech_metadata", style: instructions }],
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: { speech_config: [{ voice }] },
    });
    const output = interaction.output_audio;
    if (!output?.data) throw new Error("no audio in the response");
    return toPlayableAudio(output.data, output.mime_type);
  };
}

/**
 * TTS bytes → something an `<audio>` element plays: WAV as is, raw 16-bit PCM
 * (`audio/pcm`, `audio/L16`, or no type) wrapped as WAV at its rate (24 kHz
 * by default), any other audio type passed through.
 */
export function toPlayableAudio(
  base64: string,
  mimeType: string | undefined,
): { audio: ArrayBuffer; contentType: string } {
  const bytes = Uint8Array.from(Buffer.from(base64, "base64"));
  const mime = (mimeType ?? "").toLowerCase();
  if (isWav(bytes) || mime === "audio/wav" || mime === "audio/x-wav") {
    return { audio: toArrayBuffer(bytes), contentType: "audio/wav" };
  }
  if (mime === "" || mime.startsWith("audio/pcm") || mime.startsWith("audio/l16")) {
    const rate = /rate=(\d+)/.exec(mime);
    return {
      audio: toArrayBuffer(pcm16ToWav(bytes, rate ? Number(rate[1]) : 24_000)),
      contentType: "audio/wav",
    };
  }
  return { audio: toArrayBuffer(bytes), contentType: mime };
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
