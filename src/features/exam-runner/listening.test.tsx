import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListeningPhase } from "./listening";

afterEach(() => vi.unstubAllGlobals());

describe("ListeningPhase", () => {
  it("names the missing key, retries, and requests the audio once per session", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "NOT_CONFIGURED",
              message: "x",
              details: { missing: ["OPENAI_API_KEY"] },
            },
          }),
          { status: 503 },
        ),
      )
      .mockResolvedValueOnce(
        new Response("RIFF", { status: 200, headers: { "content-type": "audio/wav" } }),
      );
    vi.stubGlobal("fetch", fetchMock);
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();

    const props = {
      sessionId: "s-1",
      title: "Lire à l’ère des écrans",
      play: 1,
      listenings: 2,
      onEnded: () => {},
    };
    const { unmount } = render(<ListeningPhase {...props} />);
    expect(await screen.findByText(/missing OPENAI_API_KEY/)).toBeInTheDocument();
    expect(screen.getByText("AI voice · original practice script")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Start listening" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Remounting (or a second effect run) reuses the audio already fetched.
    unmount();
    render(<ListeningPhase {...props} play={2} />);
    expect(await screen.findByRole("button", { name: "Listen a second time" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
