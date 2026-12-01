import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createResponse,
  interruptTeacher,
  outOfBandTextResponse,
  steeringNote,
  updateSpeechSpeed,
} from "./client-events";
import type { ConnectionStatus, RealtimeConnectionError } from "./connection";
import type { RealtimeEvent } from "./events";
import { GeminiLiveConnection, PCM_CAPTURE_WORKLET_URL } from "./gemini-connection";
import { START_NOTE } from "./gemini-protocol";

class FakeSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readyState = FakeSocket.CONNECTING;
  binaryType = "blob";
  sent: unknown[] = [];
  closedWith: number | undefined | null = null;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly url: string) {}
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close(code?: number) {
    this.closedWith = code;
    this.readyState = FakeSocket.CLOSED;
  }
  open() {
    this.readyState = FakeSocket.OPEN;
    this.onopen?.();
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) } as MessageEvent);
  }
  serverClose(code = 1011) {
    this.readyState = FakeSocket.CLOSED;
    this.onclose?.({ code } as CloseEvent);
  }
}

class FakeWorkletNode {
  port = { onmessage: null as ((event: MessageEvent) => void) | null };
  disconnect = vi.fn();
  constructor(
    readonly context: unknown,
    readonly name: string,
  ) {
    worklets.push(this);
  }
}

function fakeContext() {
  const sources: {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onended: (() => void) | null;
  }[] = [];
  const context = {
    state: "running" as AudioContextState,
    sampleRate: 48_000,
    currentTime: 0,
    sources,
    audioWorklet: { addModule: vi.fn(async () => {}) },
    createMediaStreamDestination: () => ({ stream: { id: "teacher-stream" } }),
    createGain: () => ({ connect: vi.fn() }),
    createBuffer: (_channels: number, length: number, sampleRate: number) => ({
      duration: length / sampleRate,
      copyToChannel: vi.fn(),
    }),
    createBufferSource: () => {
      const source = {
        buffer: null,
        connect: vi.fn(),
        disconnect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        onended: null as (() => void) | null,
      };
      sources.push(source);
      return source;
    },
    createMediaStreamSource: () => ({ connect: vi.fn(), disconnect: vi.fn() }),
    resume: vi.fn(async () => {}),
    close: vi.fn(async () => {
      context.state = "closed";
    }),
  };
  return context;
}

let sockets: FakeSocket[];
let worklets: FakeWorkletNode[];
let context: ReturnType<typeof fakeContext>;
let events: RealtimeEvent[];
let statuses: [ConnectionStatus, RealtimeConnectionError | undefined][];
let track: { enabled: boolean; readyState: string; stop: ReturnType<typeof vi.fn> };
let audio: { srcObject: unknown; play: ReturnType<typeof vi.fn> };

let voice: boolean[];

function connection() {
  return new GeminiLiveConnection({
    onVoiceActivity: (speaking) => voice.push(speaking),
    getCredentials: async () => ({
      token: "auth_tokens/t1",
      model: "gemini-3.8-live",
      apiVersion: "v1beta",
    }),
    stream: { getAudioTracks: () => [track] } as unknown as MediaStream,
    audioElement: audio as unknown as HTMLAudioElement,
    onEvent: (event) => events.push(event),
    onStatusChange: (status, error) => statuses.push([status, error]),
    createWebSocket: (url) => {
      const socket = new FakeSocket(url);
      sockets.push(socket);
      return socket as unknown as WebSocket;
    },
    createAudioContext: () => context as unknown as AudioContext,
    connectTimeoutMs: 1000,
    now: () => 0,
  });
}

/** Opens the socket and completes setup. */
async function connected() {
  const live = connection();
  const done = live.connect();
  await vi.waitFor(() => expect(sockets).toHaveLength(1));
  sockets[0]!.open();
  sockets[0]!.receive({ setupComplete: {} });
  await done;
  return live;
}

beforeEach(() => {
  sockets = [];
  voice = [];
  worklets = [];
  context = fakeContext();
  events = [];
  statuses = [];
  track = { enabled: true, readyState: "live", stop: vi.fn() };
  audio = { srcObject: null, play: vi.fn(async () => {}) };
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.stubGlobal("AudioWorkletNode", FakeWorkletNode);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GeminiLiveConnection", () => {
  it("connects with the token, sends only model + resumption, and plays into the audio element", async () => {
    const live = await connected();
    expect(sockets[0]!.url).toContain("BidiGenerateContentConstrained?access_token=auth_tokens/t1");
    expect(sockets[0]!.sent[0]).toEqual({
      setup: { model: "models/gemini-3.8-live", sessionResumption: {} },
    });
    expect(context.audioWorklet.addModule).toHaveBeenCalledWith(PCM_CAPTURE_WORKLET_URL);
    expect(audio.srcObject).toEqual({ id: "teacher-stream" });
    expect(events[0]).toEqual({ type: "session.created" });
    expect(live.status).toBe("connected");
  });

  it("opens the learner's turn on speech (with pre-roll) and sends only 16 kHz PCM", async () => {
    await connected();
    const port = worklets[0]!.port;
    const block = (level: number) => ({ data: new Float32Array(2048).fill(level) }) as MessageEvent;
    port.onmessage?.(block(0)); // silence between turns: nothing is sent
    expect(sockets[0]!.sent).toHaveLength(1); // the setup only
    for (let index = 0; index < 6; index++) port.onmessage?.(block(0.1));
    const sent = sockets[0]!.sent.slice(1) as Record<string, { audio?: { mimeType: string } }>[];
    expect(sent[0]).toEqual({ realtimeInput: { activityStart: {} } });
    expect(
      sent
        .slice(1)
        .every((message) => message.realtimeInput?.audio?.mimeType === "audio/pcm;rate=16000"),
    ).toBe(true);
    expect(voice).toEqual([true]);
  });

  it("keeps the turn open through a thinking pause and ends it after 10 s of silence", async () => {
    let clock = 0;
    const live = new GeminiLiveConnection({
      getCredentials: async () => ({
        token: "auth_tokens/t1",
        model: "gemini-3.8-live",
        apiVersion: "v1beta",
      }),
      stream: { getAudioTracks: () => [track] } as unknown as MediaStream,
      audioElement: audio as unknown as HTMLAudioElement,
      onEvent: (event) => events.push(event),
      onVoiceActivity: (speaking) => voice.push(speaking),
      createWebSocket: (url) => {
        const socket = new FakeSocket(url);
        sockets.push(socket);
        return socket as unknown as WebSocket;
      },
      createAudioContext: () => context as unknown as AudioContext,
      now: () => clock,
    });
    const done = live.connect();
    await vi.waitFor(() => expect(sockets).toHaveLength(1));
    sockets[0]!.open();
    sockets[0]!.receive({ setupComplete: {} });
    await done;
    const port = worklets[0]!.port;
    const block = (level: number) => ({ data: new Float32Array(2048).fill(level) }) as MessageEvent;
    const ends = () =>
      sockets[0]!.sent.filter((message) => JSON.stringify(message).includes("activityEnd"));
    for (let index = 0; index < 6; index++) port.onmessage?.(block(0.1));
    clock = 6000; // a 6-second pause to think
    port.onmessage?.(block(0));
    expect(ends()).toHaveLength(0);
    port.onmessage?.(block(0.1)); // continues the answer
    clock = 15_000;
    port.onmessage?.(block(0));
    expect(ends()).toHaveLength(0);
    clock = 16_100; // 10 s since the last sound
    port.onmessage?.(block(0));
    expect(ends()).toHaveLength(1);
    expect(voice).toEqual([true, false]);
  });

  it('"I\'ve finished" ends the turn at once; muting ends it too', async () => {
    const live = await connected();
    const port = worklets[0]!.port;
    for (let index = 0; index < 6; index++) {
      port.onmessage?.({ data: new Float32Array(2048).fill(0.1) } as MessageEvent);
    }
    expect(live.endTurn()).toBe(true);
    expect(sockets[0]!.sent.at(-1)).toEqual({ realtimeInput: { activityEnd: {} } });
    expect(live.endTurn()).toBe(false);
    for (let index = 0; index < 6; index++) {
      port.onmessage?.({ data: new Float32Array(2048).fill(0.1) } as MessageEvent);
    }
    track.enabled = false;
    port.onmessage?.({ data: new Float32Array(2048) } as MessageEvent);
    expect(sockets[0]!.sent.at(-1)).toEqual({ realtimeInput: { activityEnd: {} } });
    expect(voice).toEqual([true, false, true, false]);
  });

  it("asks the teacher to start, then sends steering notes as labelled text", async () => {
    const live = await connected();
    expect(live.send(createResponse())).toBe(true);
    expect(sockets[0]!.sent.at(-1)).toEqual({
      clientContent: {
        turns: [{ role: "user", parts: [{ text: `[Classroom note] ${START_NOTE}` }] }],
        turnComplete: true,
      },
    });
    expect(live.send(updateSpeechSpeed(0.8))).toBe(true);
    expect(live.send(steeringNote("Repeat the last question."))).toBe(true);
    expect(live.send(createResponse())).toBe(true);
    const content = sockets[0]!.sent.at(-1) as {
      clientContent: { turns: { parts: { text: string }[] }[] };
    };
    expect(content.clientContent.turns[0]!.parts[0]!.text).toMatch(
      /^\[Classroom note\] From now on, speak at about 80% .*\nRepeat the last question\.$/,
    );
  });

  it("refuses out-of-band answers (not available in Gemini Live)", async () => {
    const live = await connected();
    expect(live.send(outOfBandTextResponse("pronunciation", "…"))).toBe(false);
  });

  it("plays teacher audio and reports when it starts", async () => {
    await connected();
    sockets[0]!.receive({
      serverContent: {
        modelTurn: {
          parts: [{ inlineData: { mimeType: "audio/pcm;rate=24000", data: "AAAAAA==" } }],
        },
        outputTranscription: { text: "Bonjour" },
      },
    });
    expect(context.sources).toHaveLength(1);
    expect(context.sources[0]!.start).toHaveBeenCalled();
    expect(events.map((event) => event.type)).toEqual([
      "session.created",
      "response.created",
      "response.output_audio_transcript.delta",
      "output_audio_buffer.started",
    ]);
  });

  it("drops queued audio on a manual interrupt", async () => {
    const live = await connected();
    sockets[0]!.receive({
      serverContent: { modelTurn: { parts: [{ inlineData: { data: "AAAAAA==" } }] } },
    });
    for (const event of interruptTeacher("ignored")) expect(live.send(event)).toBe(true);
    expect(context.sources[0]!.stop).toHaveBeenCalled();
    expect(events.at(-1)).toMatchObject({ type: "output_audio_buffer.cleared" });
  });

  it("fails with a setup error when Gemini refuses the token", async () => {
    const live = connection();
    const done = live.connect();
    await vi.waitFor(() => expect(sockets).toHaveLength(1));
    sockets[0]!.open();
    sockets[0]!.serverClose(1008);
    await expect(done).rejects.toMatchObject({ code: "setup" });
    expect(statuses.at(-1)?.[0]).toBe("failed");
    expect(track.stop).not.toHaveBeenCalled();
  });

  it("resumes the same session on a new connection after a reset", async () => {
    await connected();
    sockets[0]!.receive({ sessionResumptionUpdate: { resumable: true, newHandle: "h-1" } });
    sockets[0]!.receive({ goAway: { timeLeft: "5s" } });
    await vi.waitFor(() => expect(sockets).toHaveLength(2));
    expect(sockets[0]!.closedWith).toBe(1000);
    sockets[1]!.open();
    expect(sockets[1]!.sent[0]).toEqual({
      setup: { model: "models/gemini-3.8-live", sessionResumption: { handle: "h-1" } },
    });
    sockets[1]!.receive({ setupComplete: {} });
    await vi.waitFor(() => expect(statuses.at(-1)?.[0]).toBe("connected"));
    // Still one session for the classroom: no second session.created, no failure.
    expect(events.filter((event) => event.type === "session.created")).toHaveLength(1);
    expect(statuses.some(([status]) => status === "failed")).toBe(false);
  });

  it("reports a dropped connection it cannot resume", async () => {
    await connected();
    sockets[0]!.serverClose(1011);
    expect(statuses.at(-1)?.[0]).toBe("failed");
    expect(statuses.at(-1)?.[1]?.code).toBe("transport");
  });

  it("close() releases Web Audio and the socket but never the caller's microphone", async () => {
    const live = await connected();
    live.close();
    expect(sockets[0]!.closedWith).toBe(1000);
    expect(context.close).toHaveBeenCalled();
    expect(worklets[0]!.disconnect).toHaveBeenCalled();
    expect(audio.srcObject).toBeNull();
    expect(track.stop).not.toHaveBeenCalled();
    expect(live.status).toBe("closed");
  });
});
