import { expect, type Page } from "@playwright/test";

import { greetingEvents, learnerTurnEvents } from "../../fixtures/realtime/conversation";

/**
 * Shared E2E helpers for the classroom: an in-page loopback peer that plays
 * the realtime provider (answers the intercepted SDP POST, streams SYNTHETIC
 * events over the real data channel) plus sign-up and mock-state helpers.
 */
export const MOCK = "http://127.0.0.1:54399";
export const PASSWORD = "Bonjour2026";

export type ProviderWindow = Window & {
  __provider: {
    answer(offer: string): Promise<string>;
    drop(): void;
    /** Sends provider events on the live data channel (e.g. a learner turn). */
    emit(events: unknown[]): void;
    received: { connection: number; event: { type: string; item?: { role?: string } } }[];
    connections: number;
    /** Kinds of media tracks the browser sent to the provider. */
    trackKinds: string[];
  };
  __streams: MediaStream[];
};

export async function installProvider(
  page: Page,
  events: { greeting: unknown[]; learnerTurn: unknown[] } = {
    greeting: greetingEvents,
    learnerTurn: learnerTurnEvents,
  },
  /**
   * autoReply: answer every later (spoken) response.create with a short teacher turn.
   * outOfBandReply: text answer to out-of-band requests (`conversation: "none"`).
   */
  options: { autoReply?: boolean; outOfBandReply?: string } = {},
) {
  await page.addInitScript(
    ({ greeting, learnerTurn, autoReply, outOfBandReply }) => {
      const win = window as unknown as ProviderWindow;
      // Record microphone streams to verify they are released.
      const streams: MediaStream[] = [];
      win.__streams = streams;
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        const stream = await original(constraints);
        streams.push(stream);
        return stream;
      };

      let current: RTCPeerConnection | null = null;
      let currentChannel: RTCDataChannel | null = null;
      const provider: ProviderWindow["__provider"] = {
        received: [],
        trackKinds: [],
        connections: 0,
        drop() {
          current?.close();
        },
        emit(events: unknown[]) {
          for (const event of events) currentChannel?.send(JSON.stringify(event));
        },
        async answer(offer: string) {
          const connection = ++provider.connections;
          const peer = new RTCPeerConnection();
          current = peer;
          // The "teacher's voice": a syllable-like pulsing tone, so lip-sync has something to follow.
          const audio = new AudioContext();
          const tone = audio.createMediaStreamDestination();
          const oscillator = audio.createOscillator();
          oscillator.frequency.value = 220;
          const envelope = audio.createGain();
          envelope.gain.value = 0;
          const pulse = audio.createOscillator();
          pulse.frequency.value = 3;
          const depth = audio.createGain();
          depth.gain.value = 0.35;
          pulse.connect(depth).connect(envelope.gain);
          oscillator.connect(envelope).connect(tone);
          oscillator.start();
          pulse.start();
          void audio.resume();
          for (const track of tone.stream.getTracks()) peer.addTrack(track, tone.stream);
          peer.ontrack = ({ track }) => provider.trackKinds.push(track.kind);
          peer.ondatachannel = ({ channel }) => {
            currentChannel = channel;
            let greeted = false;
            let replies = 0;
            channel.onmessage = (message) => {
              const event = JSON.parse(String(message.data));
              provider.received.push({ connection, event });
              if (event.type === "response.create" && event.response?.conversation === "none") {
                // Out-of-band text answer: never spoken, never part of the conversation.
                const id = `resp_oob_${provider.received.length}`;
                const response = {
                  id,
                  conversation_id: null,
                  metadata: event.response.metadata ?? null,
                };
                channel.send(
                  JSON.stringify({
                    type: "response.created",
                    event_id: `${id}_1`,
                    response: { ...response, status: "in_progress" },
                  }),
                );
                channel.send(
                  JSON.stringify({
                    type: "response.done",
                    event_id: `${id}_2`,
                    response: {
                      ...response,
                      status: outOfBandReply ? "completed" : "failed",
                      output: outOfBandReply
                        ? [
                            {
                              type: "message",
                              role: "assistant",
                              content: [{ type: "output_text", text: outOfBandReply }],
                            },
                          ]
                        : [],
                    },
                  }),
                );
                return;
              }
              if (event.type === "response.create" && (greeted || connection > 1) && autoReply) {
                // Any later reply: one short synthetic teacher/examiner turn.
                const n = ++replies;
                const id = `resp_auto_${connection}_${n}`;
                const item = `item_auto_${connection}_${n}`;
                const replyEvents = [
                  {
                    type: "response.created",
                    event_id: `${id}_1`,
                    response: { id, status: "in_progress" },
                  },
                  { type: "output_audio_buffer.started", event_id: `${id}_2`, response_id: id },
                  {
                    type: "response.output_audio_transcript.done",
                    event_id: `${id}_3`,
                    response_id: id,
                    item_id: item,
                    output_index: 0,
                    content_index: 0,
                    transcript: `Merci. (réponse ${n})`,
                  },
                  {
                    type: "response.done",
                    event_id: `${id}_4`,
                    response: { id, status: "completed" },
                  },
                  { type: "output_audio_buffer.stopped", event_id: `${id}_5`, response_id: id },
                ];
                for (const reply of replyEvents) channel.send(JSON.stringify(reply));
              }
              if (event.type === "response.create" && !greeted && connection === 1) {
                greeted = true;
                for (const item of greeting) channel.send(JSON.stringify(item));
                setTimeout(() => {
                  for (const item of learnerTurn) channel.send(JSON.stringify(item));
                }, 300);
              }
            };
          };
          await peer.setRemoteDescription({ type: "offer", sdp: offer });
          await peer.setLocalDescription(await peer.createAnswer());
          await new Promise<void>((resolve) => {
            if (peer.iceGatheringState === "complete") return resolve();
            peer.onicegatheringstatechange = () => {
              if (peer.iceGatheringState === "complete") resolve();
            };
          });
          return peer.localDescription!.sdp;
        },
      };
      win.__provider = provider;
    },
    {
      ...events,
      autoReply: options.autoReply ?? false,
      outOfBandReply: options.outOfBandReply ?? "",
    },
  );

  const sdpRequests: { authorization: string | null; contentType: string | null }[] = [];
  await page.route("https://api.openai.com/**", async (route) => {
    const request = route.request();
    if (!request.url().endsWith("/v1/realtime/calls")) return route.abort();
    sdpRequests.push({
      authorization: request.headers()["authorization"] ?? null,
      contentType: request.headers()["content-type"] ?? null,
    });
    const answer = await page.evaluate(
      (offer) => (window as unknown as ProviderWindow).__provider.answer(offer),
      request.postData() ?? "",
    );
    await route.fulfill({ status: 201, contentType: "application/sdp", body: answer });
  });
  return sdpRequests;
}

export async function signUpOnboarded(page: Page, name: string) {
  const email = `${name.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/onboarding$/);
  await page.request.post(`${MOCK}/__onboard`, { data: { email } });
  return email;
}

export async function mockState(page: Page, email: string) {
  return (await page.request.get(`${MOCK}/__state?email=${encodeURIComponent(email)}`)).json();
}
