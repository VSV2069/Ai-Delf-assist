import { build } from "esbuild";

import { fakeVoiceFile } from "./helpers/fake-voice";
import { expect, test } from "./helpers/fixtures";

/**
 * Runs the real `GeminiLiveConnection` in Chromium — real AudioWorklet
 * capture from a fake microphone, real Web Audio playback, the app's real
 * CSP — against a LOCAL stand-in for the Gemini Live WebSocket
 * (`page.routeWebSocket`). The stand-in follows the documented protocol
 * (setup → setupComplete, realtimeInput audio, clientContent, serverContent
 * with 24 kHz PCM and transcriptions). It never contacts Google.
 */
let bundle = "";

test.beforeAll(async () => {
  const result = await build({
    stdin: {
      contents: `
        export { GeminiLiveConnection } from "./src/lib/realtime/gemini-connection";
        export { createResponse, steeringNote } from "./src/lib/realtime/client-events";
      `,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    format: "iife",
    globalName: "GeminiTransport",
    platform: "browser",
    write: false,
    target: "chrome120",
  });
  bundle = result.outputFiles[0]!.text;
});

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${fakeVoiceFile()}`,
      "--autoplay-policy=no-user-gesture-required",
    ],
  },
});

/** 0.4 s of a 440 Hz tone as base64 16-bit PCM at 24 kHz (synthetic teacher audio). */
function tone(): string {
  const rate = 24_000;
  const samples = Math.round(rate * 0.4);
  const buffer = Buffer.alloc(samples * 2);
  for (let index = 0; index < samples; index++) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * index) / rate) * 8000), index * 2);
  }
  return buffer.toString("base64");
}

test("streams 16 kHz microphone audio and plays Gemini's reply under the app's CSP", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "Chromium fake media, once");

  const received: {
    setup?: unknown;
    activityStarts: number;
    audioChunks: number;
    mimeTypes: Set<string>;
    content: unknown[];
  } = { activityStarts: 0, audioChunks: 0, mimeTypes: new Set(), content: [] };
  let url = "";
  await page.routeWebSocket(/generativelanguage\.googleapis\.com/, (socket) => {
    url = socket.url();
    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw)) as Record<string, unknown>;
      if (message.setup) {
        received.setup = message.setup;
        socket.send(JSON.stringify({ setupComplete: {} }));
        socket.send(
          JSON.stringify({ sessionResumptionUpdate: { resumable: true, newHandle: "handle-1" } }),
        );
        return;
      }
      const input = message.realtimeInput as
        { audio?: { mimeType: string }; activityStart?: object } | undefined;
      if (input?.activityStart) {
        received.activityStarts += 1;
        return;
      }
      if (input?.audio) {
        received.audioChunks += 1;
        received.mimeTypes.add(input.audio.mimeType);
        return;
      }
      if (message.clientContent) {
        received.content.push(message.clientContent);
        // The examiner/teacher answers the start note: audio + transcript.
        socket.send(
          JSON.stringify({
            serverContent: {
              modelTurn: {
                parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: tone() } }],
              },
              outputTranscription: { text: "Bonjour, je suis votre examinatrice." },
            },
          }),
        );
        socket.send(JSON.stringify({ serverContent: { generationComplete: true } }));
        socket.send(JSON.stringify({ serverContent: { turnComplete: true } }));
        // Then the candidate answers (synthetic transcript, no confidence).
        socket.send(
          JSON.stringify({ serverContent: { inputTranscription: { text: "Bonjour madame." } } }),
        );
      }
    });
  });

  await page.goto("/setup");
  await page.addScriptTag({ content: bundle });

  const result = await page.evaluate(async () => {
    type Transport = {
      GeminiLiveConnection: new (options: Record<string, unknown>) => {
        connect(): Promise<void>;
        send(event: unknown): boolean;
        close(): void;
        status: string;
      };
      createResponse(): unknown;
    };
    const { GeminiLiveConnection, createResponse } = (
      window as unknown as { GeminiTransport: Transport }
    ).GeminiTransport;
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioElement = document.createElement("audio");
    const events: string[] = [];
    const connection = new GeminiLiveConnection({
      getCredentials: async () => ({
        token: "auth_tokens/e2e-local",
        model: "gemini-3.8-live",
        apiVersion: "v1beta",
      }),
      stream: microphone,
      audioElement,
      onEvent: (event: { type: string }) => events.push(event.type),
    });
    await connection.connect();
    const sent = connection.send(createResponse());

    const deadline = Date.now() + 8000;
    while (!events.includes("output_audio_buffer.stopped") && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const playing =
      audioElement.srcObject instanceof MediaStream
        ? audioElement.srcObject.getAudioTracks().length
        : 0;
    const statusBefore = connection.status;
    connection.close();
    return {
      sent,
      events,
      playing,
      statusBefore,
      microphoneLive: microphone.getAudioTracks().every((track) => track.readyState === "live"),
    };
  });

  expect(url).toContain(
    "/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token=auth_tokens/e2e-local",
  );
  // The browser sends only the model and resumption; everything else is locked in the token.
  expect(received.setup).toEqual({ model: "models/gemini-3.8-live", sessionResumption: {} });
  expect(result.sent).toBe(true);
  expect(received.content).toHaveLength(1);
  // Speech opens the learner's turn (the device decides turns), then 16 kHz audio flows.
  expect(received.activityStarts).toBe(1);
  expect(received.audioChunks).toBeGreaterThan(5);
  expect([...received.mimeTypes]).toEqual(["audio/pcm;rate=16000"]);
  expect(result.playing).toBe(1);
  expect(result.statusBefore).toBe("connected");
  expect(result.events).toEqual(
    expect.arrayContaining([
      "session.created",
      "response.created",
      "response.output_audio_transcript.delta",
      "output_audio_buffer.started",
      "response.output_audio_transcript.done",
      "response.done",
      "output_audio_buffer.stopped",
      "input_audio_buffer.speech_started",
      "conversation.item.input_audio_transcription.delta",
    ]),
  );
  // close() releases Web Audio and the socket but leaves the caller's microphone alone.
  expect(result.microphoneLive).toBe(true);
});
