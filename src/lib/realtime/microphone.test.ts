import { describe, expect, it, vi } from "vitest";

import {
  MICROPHONE_CONSTRAINTS,
  MICROPHONE_ERROR_MESSAGES,
  MicrophoneError,
  queryMicrophonePermission,
  requestMicrophone,
  stopMediaStream,
  toMicrophoneError,
} from "./microphone";

const domError = (name: string) => Object.assign(new Error(name), { name });

describe("requestMicrophone", () => {
  it("requests audio only, with echo cancellation", async () => {
    const stream = {} as MediaStream;
    const getUserMedia = vi.fn(async () => stream);
    await expect(requestMicrophone({ getUserMedia }, true)).resolves.toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith(MICROPHONE_CONSTRAINTS);
    expect(MICROPHONE_CONSTRAINTS).toMatchObject({
      audio: { echoCancellation: true },
      video: false,
    });
  });

  it.each([
    ["NotAllowedError", "denied"],
    ["NotFoundError", "not_found"],
    ["OverconstrainedError", "not_found"],
    ["NotReadableError", "in_use"],
    ["AbortError", "in_use"],
    ["SecurityError", "insecure_context"],
    ["TypeError", "unsupported"],
    ["SomethingElse", "unknown"],
  ])("maps %s to %s", async (name, code) => {
    const getUserMedia = vi.fn(async () => {
      throw domError(name);
    });
    await expect(requestMicrophone({ getUserMedia }, true)).rejects.toMatchObject({ code });
  });

  it("refuses insecure contexts and missing APIs before prompting", async () => {
    const getUserMedia = vi.fn();
    await expect(requestMicrophone({ getUserMedia }, false)).rejects.toMatchObject({
      code: "insecure_context",
    });
    await expect(requestMicrophone(undefined, true)).rejects.toMatchObject({
      code: "unsupported",
    });
    expect(getUserMedia).not.toHaveBeenCalled();
  });
});

describe("queryMicrophonePermission", () => {
  it("returns the permission state", async () => {
    const query = vi.fn(async () => ({ state: "granted" }) as PermissionStatus);
    await expect(queryMicrophonePermission({ query })).resolves.toBe("granted");
  });

  it("treats unsupported queries as unknown, not denied", async () => {
    const query = vi.fn(async () => {
      throw new TypeError("microphone is not a valid permission name");
    });
    await expect(queryMicrophonePermission({ query })).resolves.toBe("unknown");
    await expect(queryMicrophonePermission(undefined)).resolves.toBe("unknown");
  });
});

describe("helpers", () => {
  it("stops every track", () => {
    const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];
    stopMediaStream({ getTracks: () => tracks } as unknown as MediaStream);
    for (const track of tracks) expect(track.stop).toHaveBeenCalled();
    expect(() => stopMediaStream(null)).not.toThrow();
  });

  it("keeps MicrophoneError instances and has a message for every code", () => {
    const error = new MicrophoneError("denied");
    expect(toMicrophoneError(error)).toBe(error);
    for (const message of Object.values(MICROPHONE_ERROR_MESSAGES)) {
      expect(message.title.length).toBeGreaterThan(0);
      expect(message.help.length).toBeGreaterThan(0);
    }
  });
});
