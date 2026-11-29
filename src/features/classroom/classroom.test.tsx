import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const markSessionLiveAction = vi.fn();
const completeSessionAction = vi.fn();
const startSessionAction = vi.fn();
vi.mock("./actions", () => ({
  markSessionLiveAction: (...args: unknown[]) => markSessionLiveAction(...args),
  completeSessionAction: (...args: unknown[]) => completeSessionAction(...args),
  startSessionAction: (...args: unknown[]) => startSessionAction(...args),
}));
const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { Classroom } = await import("./classroom");
const { StartSessionButton } = await import("./start-session-button");

const session = {
  id: "6f9619ff-8b86-4d11-b42d-00c04fc964ff",
  kind: "lesson" as const,
  mode: "friendly" as const,
  level: "B1",
  status: "created" as const,
  materialId: null,
  topic: null,
  focusRuleKey: null,
  startedAt: null,
  endedAt: null,
  durationSeconds: null,
};

const getUserMedia = vi.fn();

beforeEach(() => {
  getUserMedia.mockReset();
  push.mockReset();
  startSessionAction.mockReset();
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
});

function renderClassroom(storeTranscripts = true) {
  return render(
    <Classroom
      session={session}
      title="Souvenirs d’enfance"
      subtitle="Describe your childhood."
      storeTranscripts={storeTranscripts}
      subtitlesEnabled
      supportLanguage="en"
    />,
  );
}

describe("Classroom", () => {
  it("waits for the learner to join before touching the microphone", () => {
    renderClassroom();
    expect(screen.getByRole("heading", { name: "Souvenirs d’enfance" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join the lesson" })).toBeInTheDocument();
    expect(screen.getByText("The text transcript is saved to your history.")).toBeInTheDocument();
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it("says plainly when transcripts are off", () => {
    renderClassroom(false);
    expect(screen.getByText(/Transcripts are off: nothing is saved/)).toBeInTheDocument();
  });

  it("explains a blocked microphone and offers a retry", async () => {
    getUserMedia.mockRejectedValue(Object.assign(new Error("x"), { name: "NotAllowedError" }));
    const user = userEvent.setup();
    renderClassroom();
    await user.click(screen.getByRole("button", { name: "Join the lesson" }));
    expect(await screen.findByText("Microphone access is blocked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(markSessionLiveAction).not.toHaveBeenCalled();
  });

  it("releases the microphone if the learner leaves while connecting", async () => {
    const stop = vi.fn();
    getUserMedia.mockResolvedValue({
      getTracks: () => [{ stop }],
      getAudioTracks: () => [{ stop }],
    });
    const fetchMock = vi.fn(() => new Promise<Response>(() => {}));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    const { unmount } = renderClassroom();
    await user.click(screen.getByRole("button", { name: "Join the lesson" }));
    expect(await screen.findByText("Connecting to Camille…")).toBeInTheDocument();
    unmount();
    expect(stop).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("StartSessionButton", () => {
  it("is disabled with an explanation when the AI teacher is not configured", () => {
    render(<StartSessionButton input={{ kind: "practice" }} label="Start" available={false} />);
    expect(screen.getByRole("button", { name: "Start" })).toBeDisabled();
    expect(screen.getByText(/not configured on this deployment/)).toBeInTheDocument();
  });

  it("creates the session and opens the classroom", async () => {
    startSessionAction.mockResolvedValue({ ok: true, data: { sessionId: "abc" } });
    const user = userEvent.setup();
    render(<StartSessionButton input={{ kind: "practice" }} label="Start" available />);
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(startSessionAction).toHaveBeenCalledWith({ kind: "practice" });
    expect(push).toHaveBeenCalledWith("/classroom/abc");
  });

  it("shows the server's message when starting fails", async () => {
    startSessionAction.mockResolvedValue({
      ok: false,
      message: "You’ve reached the limit for now.",
    });
    const user = userEvent.setup();
    render(<StartSessionButton input={{ kind: "practice" }} label="Start" available />);
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You’ve reached the limit for now.");
    expect(push).not.toHaveBeenCalled();
  });
});
