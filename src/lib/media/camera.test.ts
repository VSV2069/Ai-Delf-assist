import { describe, expect, it, vi } from "vitest";

import { CAMERA_CONSTRAINTS, CAMERA_ERROR_MESSAGES, requestCamera } from "./camera";

describe("requestCamera", () => {
  it("asks for video only (the camera never carries audio)", async () => {
    const stream = {} as MediaStream;
    const getUserMedia = vi.fn(async () => stream);
    await expect(requestCamera({ getUserMedia }, true)).resolves.toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith(CAMERA_CONSTRAINTS);
    expect(CAMERA_CONSTRAINTS.audio).toBe(false);
  });

  it("maps failures and says the voice lesson continues", async () => {
    const getUserMedia = vi.fn(async () => {
      throw Object.assign(new Error("x"), { name: "NotAllowedError" });
    });
    await expect(requestCamera({ getUserMedia }, true)).rejects.toMatchObject({ code: "denied" });
    await expect(requestCamera({ getUserMedia }, false)).rejects.toMatchObject({
      code: "insecure_context",
    });
    await expect(requestCamera(undefined, true)).rejects.toMatchObject({ code: "unsupported" });
    expect(CAMERA_ERROR_MESSAGES.denied).toMatch(/continues/);
  });
});
