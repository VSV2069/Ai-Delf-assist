import "server-only";

import OpenAI from "openai";

/** Audio bytes returned by text-to-speech. */
export interface ExamAudio {
  audio: ArrayBuffer;
  contentType: string;
}

export type SpeechSynthesizer = (request: {
  model: string;
  voice: string;
  input: string;
  instructions: string;
}) => Promise<ExamAudio>;

/** `audio.speech.create` (verified in the SDK: input ≤ 4096 chars, mp3 by default). */
export function sdkSynthesizer(apiKey: string, baseURL?: string): SpeechSynthesizer {
  const client = new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 90_000 });
  return async ({ model, voice, input, instructions }) => {
    const response = await client.audio.speech.create({
      model,
      voice,
      input,
      instructions,
      response_format: "mp3",
    });
    return {
      audio: await response.arrayBuffer(),
      contentType: response.headers.get("content-type") ?? "audio/mpeg",
    };
  };
}
