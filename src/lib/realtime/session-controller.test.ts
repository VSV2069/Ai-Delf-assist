import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { greetingEvents, learnerTurnEvents } from "../../../tests/fixtures/realtime/conversation";

import type { RealtimeClientEvent } from "./client-events";
import { RealtimeConnectionError, type RealtimeConnectionOptions } from "./connection";
import { CredentialsError, type BrowserRealtimeCredentials } from "./credentials";
import { parseServerMessage } from "./events";
import { MicrophoneError } from "./microphone";
import { RealtimeSessionController, type ClassroomPhase } from "./session-controller";

const credentials: BrowserRealtimeCredentials = {
  provider: "openai",
  clientSecret: "ek_1",
  expiresAt: "2026-11-28T10:02:00.000Z",
  model: "gpt-realtime-2.1",
  engineVersion: "conv-test",
  plan: { speechSpeed: 0.95, pauses: { nudgeSeconds: 8, helpSeconds: 20 } },
};

class FakeConnection {
  sent: RealtimeClientEvent[] = [];
  closed = false;
  constructor(
    readonly options: RealtimeConnectionOptions,
    private readonly outcome: () => Promise<void>,
  ) {}
  async connect() {
    try {
      await this.options.getClientSecret(new AbortController().signal);
    } catch (cause) {
      // Same wrapping as the real RealtimeConnection.
      throw new RealtimeConnectionError("credentials", { cause });
    }
    await this.outcome();
  }
  send(event: RealtimeClientEvent) {
    this.sent.push(event);
    return true;
  }
  close() {
    this.closed = true;
  }
  emit(raw: unknown) {
    const parsed = parseServerMessage(JSON.stringify(raw));
    if (parsed.kind === "event") this.options.onEvent(parsed.event);
  }
  drop() {
    this.options.onStatusChange?.("failed", new RealtimeConnectionError("transport"));
  }
}

let track: { enabled: boolean; stop: ReturnType<typeof vi.fn> };
let microphone: MediaStream;
let connections: FakeConnection[];
let outcomes: (() => Promise<void>)[];
let fetchCredentials: Mock<
  (sessionId: string, signal: AbortSignal) => Promise<BrowserRealtimeCredentials>
>;
let requestMicrophone: Mock<() => Promise<MediaStream>>;
let phases: ClassroomPhase[];

function controller(overrides: { maxReconnectAttempts?: number } = {}) {
  const instance = new RealtimeSessionController({
    sessionId: "s-1",
    audioElement: {} as HTMLAudioElement,
    requestMicrophone,
    fetchCredentials,
    createConnection: (options) => {
      const connection = new FakeConnection(options, outcomes.shift() ?? (async () => {}));
      connections.push(connection);
      return connection;
    },
    reconnectDelayMs: 10,
    ...overrides,
  });
  instance.subscribe(() => {
    const { phase } = instance.getSnapshot();
    if (phases.at(-1) !== phase) phases.push(phase);
  });
  return instance;
}

beforeEach(() => {
  track = { enabled: true, stop: vi.fn() };
  microphone = {
    getAudioTracks: () => [track],
    getTracks: () => [track],
  } as unknown as MediaStream;
  connections = [];
  outcomes = [];
  fetchCredentials = vi.fn(async () => credentials);
  requestMicrophone = vi.fn(async () => microphone);
  phases = [];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("RealtimeSessionController", () => {
  it("goes microphone → connecting → live and asks the teacher to greet", async () => {
    const classroom = controller();
    await classroom.start();
    expect(phases).toEqual(["requesting_microphone", "connecting", "live"]);
    expect(fetchCredentials).toHaveBeenCalledWith("s-1", expect.any(AbortSignal));
    expect(classroom.getSnapshot().plan).toEqual(credentials.plan);
    expect(connections[0]?.sent).toEqual([{ type: "response.create" }]);
  });

  it("builds the transcript from provider events and counts provider errors", async () => {
    const classroom = controller();
    await classroom.start();
    for (const event of [...greetingEvents, ...learnerTurnEvents]) connections[0]?.emit(event);
    connections[0]?.emit({ type: "error", event_id: "e", error: { type: "x", message: "y" } });
    const snapshot = classroom.getSnapshot();
    expect(snapshot.transcript.turns.map((turn) => turn.role)).toEqual(["teacher", "learner"]);
    expect(snapshot.providerErrors).toBe(1);
  });

  it("reports microphone failures without contacting the server", async () => {
    requestMicrophone.mockRejectedValue(new MicrophoneError("denied"));
    const classroom = controller();
    await classroom.start();
    expect(classroom.getSnapshot()).toMatchObject({
      phase: "failed",
      failure: { kind: "microphone", code: "denied" },
    });
    expect(fetchCredentials).not.toHaveBeenCalled();
  });

  it("names missing configuration and releases the microphone", async () => {
    fetchCredentials.mockRejectedValue(
      new CredentialsError("NOT_CONFIGURED", "Not configured.", 503, {
        missing: ["OPENAI_API_KEY"],
      }),
    );
    const classroom = controller();
    await classroom.start();
    expect(classroom.getSnapshot()).toMatchObject({
      phase: "failed",
      failure: {
        kind: "credentials",
        code: "NOT_CONFIGURED",
        message: "Not configured.",
        missing: ["OPENAI_API_KEY"],
      },
    });
    expect(track.stop).toHaveBeenCalled();
  });

  it("can retry after a failure", async () => {
    outcomes.push(async () => {
      throw new RealtimeConnectionError("sdp_exchange", { httpStatus: 500 });
    });
    const classroom = controller();
    await classroom.start();
    expect(classroom.getSnapshot().failure).toEqual({ kind: "connection", code: "sdp_exchange" });
    await classroom.start();
    expect(classroom.getSnapshot().phase).toBe("live");
    expect(requestMicrophone).toHaveBeenCalledTimes(2);
  });

  it("reconnects after a drop and restores the conversation", async () => {
    vi.useFakeTimers();
    const classroom = controller();
    await classroom.start();
    for (const event of [...greetingEvents, ...learnerTurnEvents]) connections[0]?.emit(event);

    connections[0]?.drop();
    expect(classroom.getSnapshot()).toMatchObject({ phase: "reconnecting", reconnectAttempts: 1 });
    expect(connections[0]?.closed).toBe(true);
    await vi.advanceTimersByTimeAsync(10);

    expect(classroom.getSnapshot().phase).toBe("live");
    expect(fetchCredentials).toHaveBeenCalledTimes(2);
    const sent = connections[1]?.sent ?? [];
    expect(sent.slice(0, 2)).toEqual([
      {
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "assistant",
          content: [
            { type: "output_text", text: "Bonjour Marie ! Qu’avez-vous fait ce week-end ?" },
          ],
        },
      },
      {
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "user",
          content: [{ type: "input_text", text: "Je suis allé au marché" }],
        },
      },
    ]);
    expect(sent.at(-2)).toMatchObject({ item: { role: "system" } });
    expect(sent.at(-1)).toEqual({ type: "response.create" });
    expect(classroom.getSnapshot().transcript.turns).toHaveLength(2);
    expect(track.stop).not.toHaveBeenCalled();
  });

  it("gives up after the maximum number of reconnect attempts", async () => {
    vi.useFakeTimers();
    const classroom = controller({ maxReconnectAttempts: 1 });
    outcomes.push(async () => {});
    outcomes.push(async () => {
      throw new RealtimeConnectionError("network");
    });
    await classroom.start();
    connections[0]?.drop();
    await vi.advanceTimersByTimeAsync(10);
    expect(classroom.getSnapshot()).toMatchObject({
      phase: "failed",
      failure: { kind: "connection", code: "transport" },
    });
    expect(track.stop).toHaveBeenCalled();
  });

  it("end() closes everything, stops the microphone and ignores late events", async () => {
    const classroom = controller();
    await classroom.start();
    const connection = connections[0]!;
    classroom.end();
    expect(connection.closed).toBe(true);
    expect(track.stop).toHaveBeenCalled();
    expect(classroom.getSnapshot().phase).toBe("ended");

    connection.emit(greetingEvents[3]);
    expect(classroom.getSnapshot().transcript.turns).toEqual([]);
    expect(classroom.send({ type: "response.create" })).toBe(false);
  });

  it("end() during microphone permission releases the stream when it arrives", async () => {
    let grant: (stream: MediaStream) => void = () => {};
    requestMicrophone.mockImplementation(() => new Promise((resolve) => (grant = resolve)));
    const classroom = controller();
    const pending = classroom.start();
    classroom.end();
    grant(microphone);
    await pending;
    expect(track.stop).toHaveBeenCalled();
    expect(connections).toHaveLength(0);
    expect(classroom.getSnapshot().phase).toBe("ended");
  });

  it("end() before starting is a no-op (React StrictMode double effects)", () => {
    const classroom = controller();
    classroom.end();
    expect(classroom.getSnapshot().phase).toBe("idle");
  });

  it("can rejoin after end() and replays the conversation", async () => {
    const classroom = controller();
    await classroom.start();
    for (const event of [...greetingEvents, ...learnerTurnEvents]) connections[0]?.emit(event);
    classroom.end();
    await classroom.start();
    expect(classroom.getSnapshot().phase).toBe("live");
    expect(requestMicrophone).toHaveBeenCalledTimes(2);
    const sent = connections[1]?.sent ?? [];
    expect(sent.filter((event) => event.type === "conversation.item.create")).toHaveLength(3);
    expect(sent.at(-1)).toEqual({ type: "response.create" });
  });

  it("accepts a lazily resolved audio element", async () => {
    const element = {} as HTMLAudioElement;
    const getter = vi.fn(() => element);
    const classroom = new RealtimeSessionController({
      sessionId: "s-1",
      audioElement: getter,
      requestMicrophone,
      fetchCredentials,
      createConnection: (options) => {
        const connection = new FakeConnection(options, async () => {});
        connections.push(connection);
        return connection;
      },
    });
    expect(getter).not.toHaveBeenCalled();
    await classroom.start();
    expect(connections[0]?.options.audioElement).toBe(element);
  });

  it("nudges after a silence, then offers help, through steering notes", async () => {
    vi.useFakeTimers();
    let clock = 0;
    const onPauseAction = vi.fn((action: string) => `note:${action}`);
    const classroom = new RealtimeSessionController({
      sessionId: "s-1",
      audioElement: {} as HTMLAudioElement,
      requestMicrophone,
      fetchCredentials,
      createConnection: (options) => {
        const connection = new FakeConnection(options, async () => {});
        connections.push(connection);
        return connection;
      },
      onPauseAction,
      now: () => clock,
      pauseCheckIntervalMs: 100,
    });
    await classroom.start();
    for (const event of greetingEvents) connections[0]?.emit(event);
    connections[0]!.sent = [];

    clock = 7000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).not.toHaveBeenCalled();
    clock = 8000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).toHaveBeenCalledWith("nudge");
    expect(connections[0]?.sent).toEqual([
      {
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "system",
          content: [{ type: "input_text", text: "note:nudge" }],
        },
      },
      { type: "response.create" },
    ]);
    // The teacher's short encouragement; the silence episode continues.
    clock = 8500;
    connections[0]?.emit({ type: "response.created", event_id: "e1", response: { id: "resp_n" } });
    connections[0]?.emit({
      type: "output_audio_buffer.started",
      event_id: "e2",
      response_id: "resp_n",
    });
    clock = 10_000;
    connections[0]?.emit({
      type: "output_audio_buffer.stopped",
      event_id: "e3",
      response_id: "resp_n",
    });
    clock = 19_000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).toHaveBeenCalledTimes(1);
    clock = 20_000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).toHaveBeenLastCalledWith("help");
    expect(classroom.getSnapshot().pause.metrics).toMatchObject({ nudges: 1, helps: 1 });

    // Speaking resets the silence; no action while the learner talks.
    connections[0]?.emit(learnerTurnEvents[0]);
    clock = 60_000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).toHaveBeenCalledTimes(2);
    classroom.end();
  });

  it("never nudges while the learner is speaking, even before any transcript arrives", async () => {
    vi.useFakeTimers();
    let clock = 0;
    const onPauseAction = vi.fn((action: string) => `note:${action}`);
    const classroom = new RealtimeSessionController({
      sessionId: "s-1",
      audioElement: {} as HTMLAudioElement,
      requestMicrophone,
      fetchCredentials,
      createConnection: (options) => {
        const connection = new FakeConnection(options, async () => {});
        connections.push(connection);
        return connection;
      },
      onPauseAction,
      now: () => clock,
      pauseCheckIntervalMs: 100,
    });
    await classroom.start();
    for (const event of greetingEvents) connections[0]?.emit(event);
    // Gemini: the microphone hears the learner answering; the transcript comes later.
    clock = 2000;
    connections[0]!.options.onVoiceActivity?.(true);
    clock = 30_000; // a long answer
    await vi.advanceTimersByTimeAsync(100);
    clock = 31_000;
    connections[0]!.options.onVoiceActivity?.(false); // finished; a reply is expected
    clock = 45_000;
    await vi.advanceTimersByTimeAsync(100);
    expect(onPauseAction).not.toHaveBeenCalled();
    classroom.end();
  });

  it("changes the teacher's speed with session.update", async () => {
    const classroom = controller();
    await classroom.start();
    expect(classroom.getSnapshot().speechSpeed).toBe(0.95);
    expect(classroom.setSpeechSpeed(0.8)).toBe(true);
    expect(connections[0]?.sent.at(-1)).toEqual({
      type: "session.update",
      session: { type: "realtime", audio: { output: { speed: 0.8 } } },
    });
    expect(classroom.getSnapshot().speechSpeed).toBe(0.8);
  });

  it("mutes by disabling the track (no renegotiation)", async () => {
    const classroom = controller();
    await classroom.start();
    classroom.setMuted(true);
    expect(track.enabled).toBe(false);
    expect(classroom.getSnapshot().muted).toBe(true);
    classroom.setMuted(false);
    expect(track.enabled).toBe(true);
  });

  it("steer() interrupts an active reply, then sends the note and a response", async () => {
    const classroom = controller();
    await classroom.start();
    connections[0]?.emit(greetingEvents[1]); // response.created resp_1
    connections[0]!.sent = [];
    expect(classroom.steer("Repeat the question more slowly.")).toBe(true);
    expect(connections[0]?.sent.map((event) => event.type)).toEqual([
      "response.cancel",
      "output_audio_buffer.clear",
      "conversation.item.create",
      "response.create",
    ]);
  });

  it("asks out-of-band questions without touching the teacher's turn or the transcript", async () => {
    const classroom = controller();
    await classroom.start();
    connections[0]!.sent = [];
    expect(classroom.requestOutOfBand("pronunciation_review", "Reply with JSON.")).toBe(true);
    expect(connections[0]?.sent).toEqual([
      {
        type: "response.create",
        response: {
          conversation: "none",
          output_modalities: ["text"],
          metadata: { purpose: "pronunciation_review" },
          instructions: "Reply with JSON.",
          max_output_tokens: 600,
        },
      },
    ]);
    // A second request while one is pending is refused.
    expect(classroom.requestOutOfBand("pronunciation_review", "Again")).toBe(false);
    const before = classroom.getSnapshot();
    connections[0]?.emit({
      type: "response.created",
      event_id: "o1",
      response: {
        id: "resp_oob",
        conversation_id: null,
        metadata: { purpose: "pronunciation_review" },
      },
    });
    connections[0]?.emit({
      type: "response.done",
      event_id: "o2",
      response: {
        id: "resp_oob",
        status: "completed",
        conversation_id: null,
        metadata: { purpose: "pronunciation_review" },
        output: [
          { type: "message", content: [{ type: "output_text", text: '{"observations":[]}' }] },
        ],
      },
    });
    const after = classroom.getSnapshot();
    expect(after.outOfBand.pronunciation_review).toEqual({
      status: "done",
      text: '{"observations":[]}',
    });
    expect(after.transcript).toBe(before.transcript);
    expect(after.pause).toBe(before.pause);
  });

  it("does not ask out of band while the teacher is replying, and times out", async () => {
    vi.useFakeTimers();
    const classroom = controller();
    await classroom.start();
    connections[0]?.emit(greetingEvents[1]); // response.created resp_1 (the teacher)
    expect(classroom.requestOutOfBand("pronunciation_review", "x")).toBe(false);
    connections[0]?.emit({
      type: "response.done",
      event_id: "d",
      response: { id: "resp_1", status: "completed" },
    });
    expect(classroom.requestOutOfBand("pronunciation_review", "x")).toBe(true);
    vi.advanceTimersByTime(30_001);
    expect(classroom.getSnapshot().outOfBand.pronunciation_review).toEqual({ status: "failed" });
  });

  it("notifies subscribers with immutable snapshots", async () => {
    const classroom = controller();
    const seen = new Set<unknown>();
    classroom.subscribe(() => seen.add(classroom.getSnapshot()));
    await classroom.start();
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });
});
