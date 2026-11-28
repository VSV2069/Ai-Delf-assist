import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { levelFromSamples, MicrophoneCheck } from "./microphone-check";

const stop = vi.fn();
const stream = { getTracks: () => [{ stop }], getAudioTracks: () => [{ stop }] };
const getUserMedia = vi.fn();
const query = vi.fn();

beforeEach(() => {
  stop.mockReset();
  getUserMedia.mockReset().mockResolvedValue(stream);
  query.mockReset().mockResolvedValue({ state: "prompt" });
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
  Object.defineProperty(navigator, "permissions", { configurable: true, value: { query } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("MicrophoneCheck", () => {
  it("shows the current permission without prompting", async () => {
    render(<MicrophoneCheck />);
    expect(await screen.findByText("Permission: Not asked yet")).toBeInTheDocument();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("tests the microphone, then stops the stream after the test", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<MicrophoneCheck />);
    await user.click(screen.getByRole("button", { name: "Test microphone" }));
    expect(await screen.findByText(/Listening/)).toBeInTheDocument();
    expect(screen.getByText("Permission: Allowed")).toBeInTheDocument();
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({ audio: expect.objectContaining({ echoCancellation: true }) }),
    );

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });
    // jsdom has no Web Audio, so no level was measured.
    expect(screen.getByText("We couldn’t hear anything")).toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Test again" })).toBeInTheDocument();
  });

  it("explains how to fix a blocked microphone", async () => {
    getUserMedia.mockRejectedValue(Object.assign(new Error("x"), { name: "NotAllowedError" }));
    const user = userEvent.setup();
    render(<MicrophoneCheck />);
    await user.click(screen.getByRole("button", { name: "Test microphone" }));
    expect(await screen.findByText("Microphone access is blocked")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/site settings/);
    expect(screen.getByText("Permission: Blocked")).toBeInTheDocument();
  });

  it("releases the microphone when the component unmounts mid-test", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<MicrophoneCheck />);
    await user.click(screen.getByRole("button", { name: "Test microphone" }));
    await screen.findByText(/Listening/);
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it("can stop the test early", async () => {
    const user = userEvent.setup();
    render(<MicrophoneCheck />);
    await user.click(screen.getByRole("button", { name: "Test microphone" }));
    await user.click(await screen.findByRole("button", { name: "Stop test" }));
    expect(stop).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Test microphone" })).toBeInTheDocument();
  });
});

describe("levelFromSamples", () => {
  it("is 0 for silence and grows with amplitude", () => {
    expect(levelFromSamples(new Uint8Array(64).fill(128))).toBe(0);
    const loud = Uint8Array.from({ length: 64 }, (_, index) => (index % 2 ? 200 : 56));
    expect(levelFromSamples(loud)).toBeGreaterThan(50);
    expect(levelFromSamples(new Uint8Array(0))).toBe(0);
  });
});
