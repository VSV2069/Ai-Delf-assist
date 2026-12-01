import { ApiError as GeminiApiError } from "@google/genai";
import { describe, expect, it, vi } from "vitest";

import { pcm16ToWav } from "@/lib/realtime/pcm";

import { toGeminiProviderError, toPlayableAudio } from "./gemini";

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64");
const header = (audio: ArrayBuffer) => new DataView(audio);

describe("toPlayableAudio", () => {
  it("wraps raw PCM as WAV at the rate from the MIME type (any letter case)", () => {
    const pcm = new Uint8Array(480);
    const result = toPlayableAudio(b64(pcm), "audio/L16;codec=pcm;rate=16000");
    expect(result.contentType).toBe("audio/wav");
    expect(result.audio.byteLength).toBe(44 + 480);
    expect(header(result.audio).getUint32(24, true)).toBe(16_000);
  });

  it("assumes 24 kHz PCM when no type is given, and keeps WAV as is", () => {
    const untyped = toPlayableAudio(b64(new Uint8Array(10)), undefined);
    expect(header(untyped.audio).getUint32(24, true)).toBe(24_000);
    const wav = pcm16ToWav(new Uint8Array(10), 22_050);
    const kept = toPlayableAudio(b64(wav), "application/octet-stream");
    expect(kept).toMatchObject({ contentType: "audio/wav" });
    expect(kept.audio.byteLength).toBe(wav.length);
  });

  it("passes other audio types through", () => {
    expect(toPlayableAudio(b64(new Uint8Array([1, 2, 3])), "audio/mpeg").contentType).toBe(
      "audio/mpeg",
    );
  });
});

describe("toGeminiProviderError", () => {
  it("maps statuses without leaking provider messages", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = (status: number) => new GeminiApiError({ message: "secret detail", status });
    expect(toGeminiProviderError(error(429)).code).toBe("RATE_LIMITED");
    expect(toGeminiProviderError(error(403), "audio").code).toBe("NOT_CONFIGURED");
    const other = toGeminiProviderError(error(500), "evaluation");
    expect(other.code).toBe("PROVIDER_ERROR");
    expect(other.message).not.toContain("secret detail");
    expect(toGeminiProviderError(new TypeError("fetch failed")).message).toContain("unreachable");
  });
});
