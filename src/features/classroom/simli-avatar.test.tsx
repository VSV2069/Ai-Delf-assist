import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listeners: Record<string, () => void> = {};
const client = {
  on: vi.fn((event: string, callback: () => void) => {
    listeners[event] = callback;
  }),
  start: vi.fn(async () => {}),
  stop: vi.fn(async () => {}),
  listenToMediastreamTrack: vi.fn(),
  ClearBuffer: vi.fn(),
};
const SimliClient = vi.fn(function () {
  return client;
});
vi.mock("simli-client", () => ({ SimliClient, LogLevel: { ERROR: 2 } }));

const { SimliAvatar } = await import("./simli-avatar");

const track = { id: "track-1", kind: "audio" } as unknown as MediaStreamTrack;
const stream = { getAudioTracks: () => [track] } as unknown as MediaStream;

beforeEach(() => {
  for (const key of Object.keys(listeners)) delete listeners[key];
  vi.clearAllMocks();
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify({ avatar: { sessionToken: "st_1", iceServers: null } })),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SimliAvatar", () => {
  it("starts the SDK with the server token, streams the voice and owns the audio", async () => {
    const onOwnsAudioChange = vi.fn();
    const { rerender, unmount } = render(
      <SimliAvatar
        sessionId="s-1"
        stream={stream}
        interruptions={0}
        onOwnsAudioChange={onOwnsAudioChange}
        onUnavailable={vi.fn()}
      />,
    );
    await waitFor(() => expect(client.start).toHaveBeenCalled());
    expect(SimliClient).toHaveBeenCalledWith(
      "st_1",
      expect.any(HTMLVideoElement),
      expect.any(HTMLAudioElement),
      null,
      2,
      "livekit",
    );
    act(() => listeners.start?.());
    expect(onOwnsAudioChange).toHaveBeenLastCalledWith(true);
    expect(client.listenToMediastreamTrack).toHaveBeenCalledWith(track);
    expect(screen.getByLabelText("AI video avatar of your teacher")).toBeInTheDocument();

    rerender(
      <SimliAvatar
        sessionId="s-1"
        stream={stream}
        interruptions={1}
        onOwnsAudioChange={onOwnsAudioChange}
        onUnavailable={vi.fn()}
      />,
    );
    expect(client.ClearBuffer).toHaveBeenCalled();
    unmount();
    expect(client.stop).toHaveBeenCalled();
    expect(onOwnsAudioChange).toHaveBeenLastCalledWith(false);
  });

  it("falls back when the session cannot be created or the SDK fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 503 })),
    );
    const onUnavailable = vi.fn();
    render(
      <SimliAvatar sessionId="s-1" stream={null} interruptions={0} onUnavailable={onUnavailable} />,
    );
    await waitFor(() => expect(onUnavailable).toHaveBeenCalled());
    expect(SimliClient).not.toHaveBeenCalled();
  });

  it("falls back on SDK errors", async () => {
    const onUnavailable = vi.fn();
    render(
      <SimliAvatar
        sessionId="s-1"
        stream={stream}
        interruptions={0}
        onUnavailable={onUnavailable}
      />,
    );
    await waitFor(() => expect(client.start).toHaveBeenCalled());
    act(() => listeners.startup_error?.());
    expect(onUnavailable).toHaveBeenCalled();
  });
});
