import { build } from "esbuild";
import { expect, test } from "./helpers/fixtures";

import { greetingEvents } from "../fixtures/realtime/conversation";

/**
 * Runs the real `RealtimeConnection` in Chromium's WebRTC stack against a
 * LOCAL loopback peer that plays the provider's role (answers the SDP offer,
 * opens the `oai-events` channel, sends synthetic events and an audio track).
 * This verifies our browser transport end to end; it does not contact OpenAI.
 */
let bundle = "";

test.beforeAll(async () => {
  const result = await build({
    stdin: {
      contents: `
        export { RealtimeConnection } from "./src/lib/realtime/connection";
        export { createResponse } from "./src/lib/realtime/client-events";
      `,
      resolveDir: process.cwd(),
      loader: "ts",
    },
    bundle: true,
    format: "iife",
    globalName: "Realtime",
    platform: "browser",
    write: false,
    target: "chrome120",
  });
  bundle = result.outputFiles[0]!.text;
});

test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
  },
});

test("connects over real WebRTC, exchanges events and plays the remote audio", async ({ page }) => {
  await page.goto("/setup");
  await page.addScriptTag({ content: bundle });

  const result = await page.evaluate(async (serverEvents) => {
    type RealtimeModule = {
      RealtimeConnection: new (options: Record<string, unknown>) => {
        connect(): Promise<void>;
        send(event: unknown): boolean;
        close(): void;
        status: string;
      };
      createResponse(): unknown;
    };
    const { RealtimeConnection, createResponse } = (
      window as unknown as { Realtime: RealtimeModule }
    ).Realtime;

    // Loopback "provider".
    const provider = new RTCPeerConnection();
    const providerAudio = new AudioContext().createMediaStreamDestination();
    for (const track of providerAudio.stream.getTracks())
      provider.addTrack(track, providerAudio.stream);
    const receivedByProvider: unknown[] = [];
    let channelLabel = "";
    provider.ondatachannel = (event) => {
      const channel = event.channel;
      channelLabel = channel.label;
      channel.onmessage = (message) => receivedByProvider.push(JSON.parse(String(message.data)));
      channel.onopen = () => {
        for (const serverEvent of serverEvents) channel.send(JSON.stringify(serverEvent));
        channel.send("{not json");
      };
    };

    const requests: { url: string; headers: Record<string, string>; hasOffer: boolean }[] = [];
    const fakeFetch = async (url: string, init: RequestInit) => {
      requests.push({
        url,
        headers: init.headers as Record<string, string>,
        hasOffer: String(init.body).startsWith("v=0"),
      });
      await provider.setRemoteDescription({ type: "offer", sdp: String(init.body) });
      await provider.setLocalDescription(await provider.createAnswer());
      await new Promise<void>((resolve) => {
        if (provider.iceGatheringState === "complete") return resolve();
        provider.onicegatheringstatechange = () => {
          if (provider.iceGatheringState === "complete") resolve();
        };
      });
      return new Response(provider.localDescription!.sdp, { status: 201 });
    };

    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
    const audioElement = document.createElement("audio");
    const events: string[] = [];
    let invalid = 0;
    const statuses: string[] = [];
    const connection = new RealtimeConnection({
      getClientSecret: async () => "ek_loopback",
      stream: microphone,
      audioElement,
      onEvent: (event: { type: string }) => events.push(event.type),
      onInvalidMessage: () => invalid++,
      onStatusChange: (status: string) => statuses.push(status),
      fetch: fakeFetch,
    });
    await connection.connect();
    const sent = connection.send(createResponse());

    const deadline = Date.now() + 5000;
    while (
      (events.length < serverEvents.length || receivedByProvider.length < 1) &&
      Date.now() < deadline
    ) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    const remoteAudio =
      audioElement.srcObject instanceof MediaStream
        ? audioElement.srcObject.getAudioTracks().length
        : 0;

    connection.close();
    const micStillLive = microphone.getTracks().every((track) => track.readyState === "live");
    for (const track of microphone.getTracks()) track.stop();
    provider.close();

    return {
      statuses,
      requests,
      channelLabel,
      events,
      invalid,
      sent,
      receivedByProvider,
      remoteAudio,
      srcObjectAfterClose: audioElement.srcObject,
      micStillLive,
    };
  }, greetingEvents);

  expect(result.requests).toEqual([
    {
      url: "https://api.openai.com/v1/realtime/calls",
      headers: {
        Authorization: "Bearer ek_loopback",
        "Content-Type": "application/sdp",
        Accept: "application/sdp",
      },
      hasOffer: true,
    },
  ]);
  expect(result.channelLabel).toBe("oai-events");
  expect(result.statuses).toEqual(["connecting", "connected", "closed"]);
  expect(result.events).toEqual(greetingEvents.map((event) => event.type));
  expect(result.invalid).toBe(1);
  expect(result.sent).toBe(true);
  expect(result.receivedByProvider).toEqual([{ type: "response.create" }]);
  expect(result.remoteAudio).toBe(1);
  expect(result.srcObjectAfterClose).toBeNull();
  // The connection never stops the caller's microphone; the classroom does.
  expect(result.micStillLive).toBe(true);
});

test("a rejected SDP offer fails cleanly with its HTTP status", async ({ page }) => {
  await page.goto("/setup");
  await page.addScriptTag({ content: bundle });

  const result = await page.evaluate(async () => {
    type RealtimeModule = {
      RealtimeConnection: new (options: Record<string, unknown>) => {
        connect(): Promise<void>;
        status: string;
      };
    };
    const { RealtimeConnection } = (window as unknown as { Realtime: RealtimeModule }).Realtime;
    const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
    const statuses: string[] = [];
    const connection = new RealtimeConnection({
      getClientSecret: async () => "ek_expired",
      stream: microphone,
      audioElement: document.createElement("audio"),
      onEvent: () => {},
      onStatusChange: (status: string) => statuses.push(status),
      fetch: async () => new Response('{"error":{"message":"expired"}}', { status: 401 }),
    });
    const error = await connection.connect().then(
      () => null,
      (caught: { code: string; httpStatus?: number }) => ({
        code: caught.code,
        httpStatus: caught.httpStatus,
      }),
    );
    for (const track of microphone.getTracks()) track.stop();
    return { error, statuses, status: connection.status };
  });

  expect(result.error).toEqual({ code: "sdp_exchange", httpStatus: 401 });
  expect(result.statuses).toEqual(["connecting", "failed"]);
  expect(result.status).toBe("failed");
});
