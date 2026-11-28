import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { greetingEvents } from "../../../tests/fixtures/realtime/conversation";

import { createResponse, interruptTeacher, steeringNote } from "./client-events";
import {
  DATA_CHANNEL_LABEL,
  RealtimeConnection,
  RealtimeConnectionError,
  type ConnectionStatus,
} from "./connection";
import type { RealtimeEvent } from "./events";

class FakeDataChannel {
  readyState: RTCDataChannelState = "connecting";
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  constructor(readonly label: string) {}
  send(data: string) {
    this.sent.push(data);
  }
  close() {
    this.readyState = "closed";
  }
  open() {
    this.readyState = "open";
    this.onopen?.();
  }
  receive(data: unknown) {
    this.onmessage?.({
      data: typeof data === "string" ? data : JSON.stringify(data),
    } as MessageEvent);
  }
}

class FakePeerConnection {
  connectionState: RTCPeerConnectionState = "new";
  channel: FakeDataChannel | null = null;
  tracks: MediaStreamTrack[] = [];
  remoteDescription: RTCSessionDescriptionInit | null = null;
  closed = false;
  ontrack: ((event: RTCTrackEvent) => void) | null = null;
  onconnectionstatechange: (() => void) | null = null;
  autoOpen = true;
  addTrack(track: MediaStreamTrack) {
    this.tracks.push(track);
  }
  createDataChannel(label: string) {
    this.channel = new FakeDataChannel(label);
    return this.channel;
  }
  async createOffer() {
    return { type: "offer" as const, sdp: "v=0 offer" };
  }
  async setLocalDescription() {}
  async setRemoteDescription(description: RTCSessionDescriptionInit) {
    this.remoteDescription = description;
    if (this.autoOpen) queueMicrotask(() => this.channel?.open());
  }
  close() {
    this.closed = true;
  }
}

const track = { kind: "audio", stop: vi.fn() } as unknown as MediaStreamTrack;
const stream = {
  getAudioTracks: () => [track],
  getTracks: () => [track],
} as unknown as MediaStream;

let peer: FakePeerConnection;
let audio: { srcObject: MediaProvider | null };
let fetchMock: ReturnType<typeof vi.fn>;
let events: RealtimeEvent[];
let statuses: ConnectionStatus[];

function connection(overrides: Partial<ConstructorParameters<typeof RealtimeConnection>[0]> = {}) {
  return new RealtimeConnection({
    getClientSecret: async () => "ek_test",
    stream,
    audioElement: audio as HTMLAudioElement,
    onEvent: (event) => events.push(event),
    onStatusChange: (status) => statuses.push(status),
    createPeerConnection: () => peer as unknown as RTCPeerConnection,
    fetch: fetchMock as unknown as typeof fetch,
    connectTimeoutMs: 1000,
    ...overrides,
  });
}

beforeEach(() => {
  peer = new FakePeerConnection();
  audio = { srcObject: null };
  fetchMock = vi.fn(async () => new Response("v=0 answer", { status: 201 }));
  events = [];
  statuses = [];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("RealtimeConnection", () => {
  it("exchanges SDP with the client secret, exactly like the SDK's calls.create", async () => {
    const realtime = connection();
    await realtime.connect();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/realtime/calls");
    expect(init.method).toBe("POST");
    expect(init.body).toBe("v=0 offer");
    expect(init.headers).toEqual({
      Authorization: "Bearer ek_test",
      "Content-Type": "application/sdp",
      Accept: "application/sdp",
    });
    expect(peer.remoteDescription).toEqual({ type: "answer", sdp: "v=0 answer" });
    expect(peer.tracks).toEqual([track]);
    expect(peer.channel?.label).toBe(DATA_CHANNEL_LABEL);
    expect(statuses).toEqual(["connecting", "connected"]);
    expect(realtime.status).toBe("connected");
  });

  it("plays the remote stream and forwards validated events", async () => {
    const realtime = connection();
    const onInvalid = vi.fn();
    const withInvalid = connection({ onInvalidMessage: onInvalid });
    await realtime.connect();

    const remote = {} as MediaStream;
    peer.ontrack?.({ streams: [remote] } as unknown as RTCTrackEvent);
    expect(audio.srcObject).toBe(remote);

    for (const event of greetingEvents) peer.channel?.receive(event);
    peer.channel?.receive({ type: "rate_limits.updated", rate_limits: [] });
    expect(events.map((event) => event.type)).toEqual(greetingEvents.map((event) => event.type));

    peer = new FakePeerConnection();
    await withInvalid.connect();
    peer.channel?.receive("{broken");
    expect(onInvalid).toHaveBeenCalledTimes(1);
  });

  it("sends client events only while the channel is open", async () => {
    const realtime = connection();
    expect(realtime.send(createResponse())).toBe(false);
    await realtime.connect();
    expect(realtime.send(createResponse())).toBe(true);
    for (const event of interruptTeacher("resp_1")) realtime.send(event);
    realtime.send(steeringNote("Repeat your last question more slowly."));
    expect(peer.channel?.sent.map((message) => JSON.parse(message))).toEqual([
      { type: "response.create" },
      { type: "response.cancel", response_id: "resp_1" },
      { type: "output_audio_buffer.clear" },
      {
        type: "conversation.item.create",
        item: {
          type: "message",
          role: "system",
          content: [{ type: "input_text", text: "Repeat your last question more slowly." }],
        },
      },
    ]);
  });

  it("close() tears down the peer and audio but leaves the microphone to its owner", async () => {
    const realtime = connection();
    await realtime.connect();
    audio.srcObject = {} as MediaStream;
    realtime.close();
    realtime.close();
    expect(peer.closed).toBe(true);
    expect(peer.channel?.readyState).toBe("closed");
    expect(audio.srcObject).toBeNull();
    expect(track.stop).not.toHaveBeenCalled();
    expect(statuses).toEqual(["connecting", "connected", "closed"]);
    expect(realtime.send(createResponse())).toBe(false);
  });

  it("reports credential failures without opening a peer connection", async () => {
    const createPeerConnection = vi.fn(() => peer as unknown as RTCPeerConnection);
    const realtime = connection({
      getClientSecret: async () => {
        throw new Error("503");
      },
      createPeerConnection,
    });
    await expect(realtime.connect()).rejects.toMatchObject({ code: "credentials" });
    expect(createPeerConnection).not.toHaveBeenCalled();
    expect(statuses).toEqual(["connecting", "failed"]);
  });

  it("reports a rejected SDP offer with its HTTP status", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 401 }));
    const realtime = connection();
    const error = await realtime.connect().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(RealtimeConnectionError);
    expect(error).toMatchObject({ code: "sdp_exchange", httpStatus: 401 });
    expect(peer.closed).toBe(true);
  });

  it("reports network failures", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(connection().connect()).rejects.toMatchObject({ code: "network" });
  });

  it("times out when the event channel never opens", async () => {
    vi.useFakeTimers();
    peer.autoOpen = false;
    const pending = connection()
      .connect()
      .catch((caught: unknown) => caught);
    await vi.advanceTimersByTimeAsync(1001);
    expect(await pending).toMatchObject({ code: "transport" });
    expect(peer.closed).toBe(true);
  });

  it("fails when the connection drops after connecting", async () => {
    const realtime = connection();
    await realtime.connect();
    peer.connectionState = "failed";
    peer.onconnectionstatechange?.();
    expect(realtime.status).toBe("failed");
    expect(statuses.at(-1)).toBe("failed");
    expect(peer.closed).toBe(true);
  });

  it("closing during connect resolves quietly", async () => {
    let release: (value: string) => void = () => {};
    const realtime = connection({
      getClientSecret: () => new Promise<string>((resolve) => (release = resolve)),
    });
    const pending = realtime.connect();
    realtime.close();
    release("ek_late");
    await expect(pending).resolves.toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(realtime.status).toBe("closed");
  });

  it("can only connect once", async () => {
    const realtime = connection();
    await realtime.connect();
    await expect(realtime.connect()).rejects.toThrow("only be called once");
  });
});
