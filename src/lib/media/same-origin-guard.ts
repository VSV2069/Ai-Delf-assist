/**
 * Restricts a worker's network access to one origin. MediaPipe's runtime
 * sends usage logs to a Google endpoint on its own; inside our vision worker
 * the only allowed requests are the model and Wasm on our origin, so camera
 * analysis really stays on the device.
 */
interface GuardableScope {
  fetch: typeof fetch;
  XMLHttpRequest?: { prototype: { open: (...args: never[]) => void } };
}

export function restrictToOrigin(scope: GuardableScope, origin: string): void {
  const allowed = (url: string) => {
    try {
      return new URL(url, origin).origin === origin;
    } catch {
      return false;
    }
  };
  const originalFetch = scope.fetch.bind(scope);
  scope.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    return allowed(url)
      ? originalFetch(input, init)
      : Promise.reject(new TypeError("Blocked: this worker only talks to its own origin."));
  }) as typeof fetch;

  const prototype = scope.XMLHttpRequest?.prototype as
    { open: (method: string, url: string | URL, ...rest: unknown[]) => void } | undefined;
  if (prototype) {
    const open = prototype.open;
    prototype.open = function (
      this: unknown,
      method: string,
      url: string | URL,
      ...rest: unknown[]
    ) {
      if (!allowed(String(url))) {
        throw new DOMException(
          "Blocked: this worker only talks to its own origin.",
          "SecurityError",
        );
      }
      return open.call(this, method, url, ...rest);
    };
  }
}
