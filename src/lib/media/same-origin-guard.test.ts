import { describe, expect, it, vi } from "vitest";

import { restrictToOrigin } from "./same-origin-guard";

describe("restrictToOrigin", () => {
  it("lets same-origin requests through and blocks everything else", async () => {
    const fetchMock = vi.fn(async () => new Response("ok"));
    const open = vi.fn();
    class FakeXhr {}
    (FakeXhr.prototype as unknown as { open: typeof open }).open = open;
    const scope = { fetch: fetchMock as unknown as typeof fetch, XMLHttpRequest: FakeXhr as never };

    restrictToOrigin(scope, "https://app.example");
    await expect(scope.fetch("/vendor/mediapipe/face_landmarker.task")).resolves.toBeInstanceOf(
      Response,
    );
    await expect(scope.fetch(new URL("https://app.example/x"))).resolves.toBeInstanceOf(Response);
    await expect(scope.fetch("https://odml.pa.googleapis.com/v1/log")).rejects.toThrow("Blocked");
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const xhr = new FakeXhr() as unknown as { open: (method: string, url: string) => void };
    xhr.open("GET", "/vendor/mediapipe/wasm/vision_wasm_internal.wasm");
    expect(open).toHaveBeenCalledTimes(1);
    expect(() => xhr.open("POST", "https://odml.pa.googleapis.com/v1/log")).toThrow("Blocked");
    expect(open).toHaveBeenCalledTimes(1);
  });
});
