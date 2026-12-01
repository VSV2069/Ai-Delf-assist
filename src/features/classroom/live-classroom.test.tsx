import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { initialPauseState } from "@/ai/analysis/pause-monitor";
import { initialTranscriptState, type TranscriptTurn } from "@/lib/realtime/transcript";
import type { ClassroomSnapshot } from "@/lib/realtime/session-controller";

import { TooltipProvider } from "@/components/ui/tooltip";

import { AssistantPanel } from "./assistant-panel";
import { LiveClassroom } from "./live-classroom";
import { currentCaption } from "./teacher-stage";
import { useCamera } from "./use-camera";
import { useClassroomShortcuts } from "./use-classroom-shortcuts";

const turn = (overrides: Partial<TranscriptTurn>): TranscriptTurn => ({
  id: "t",
  role: "teacher",
  text: "",
  status: "final",
  responseId: null,
  audioStartMs: null,
  audioEndMs: null,
  confidence: null,
  ...overrides,
});

const turns: TranscriptTurn[] = [
  turn({ id: "t1", text: "Bonjour ! Qu’avez-vous fait ?" }),
  turn({
    id: "l1",
    role: "learner",
    text: "Ensuite nous avons visité le musée",
    audioStartMs: 0,
    audioEndMs: 4000,
    confidence: {
      average: 0.8,
      words: [],
      lowConfidenceSpans: [{ start: 20, end: 27, text: "visité", confidence: 0.3 }],
    },
  }),
];

function snapshot(overrides: Partial<ClassroomSnapshot> = {}): ClassroomSnapshot {
  return {
    phase: "live",
    transcript: { ...initialTranscriptState, turns },
    failure: null,
    muted: false,
    plan: { speechSpeed: 1, pauses: { nudgeSeconds: 8, helpSeconds: 20 } },
    reconnectAttempts: 0,
    providerErrors: 0,
    pause: initialPauseState(),
    speechSpeed: 1,
    remoteStream: null,
    outOfBand: {},
    provider: "openai",
    ...overrides,
  };
}

const fakeStream = () => {
  const track = { stop: vi.fn(), kind: "video" };
  return { stream: { getTracks: () => [track] } as unknown as MediaStream, track };
};

describe("AssistantPanel", () => {
  it("shows live metrics, used expressions and unclear words", () => {
    render(
      <AssistantPanel
        turns={turns}
        pauses={{ ...initialPauseState().metrics, teacherSpeakingMs: 4000 }}
        expressions={[
          { fr: "Ensuite, nous avons…", en: "Then we…" },
          { fr: "C’était génial.", en: "It was great." },
        ]}
      />,
    );
    expect(screen.getByText("50 %")).toBeInTheDocument();
    expect(screen.getByText("4 s")).toBeInTheDocument();
    expect(screen.getByText("Then we…").parentElement).toHaveTextContent("Then we… — used");
    expect(screen.getByText("It was great.").parentElement).toHaveTextContent(
      "It was great. — not used yet",
    );
    expect(screen.getByText("visité")).toBeInTheDocument();
    expect(screen.getByText(/never counted as mistakes/)).toBeInTheDocument();
  });

  it("has honest empty states", () => {
    render(<AssistantPanel turns={[]} pauses={initialPauseState().metrics} expressions={[]} />);
    expect(screen.getByText(/In free practice, just keep talking/)).toBeInTheDocument();
    expect(screen.getByText("Everything was heard clearly so far.")).toBeInTheDocument();
    expect(screen.getByText(/live correction cards arrive in a later update/)).toBeInTheDocument();
  });
});

describe("currentCaption", () => {
  it("returns the teacher's latest words", () => {
    expect(currentCaption(snapshot())).toBe("Bonjour ! Qu’avez-vous fait ?");
    expect(currentCaption(snapshot({ transcript: initialTranscriptState }))).toBeNull();
  });
});

describe("useCamera", () => {
  it("starts, stops and releases the stream on unmount", async () => {
    const { stream, track } = fakeStream();
    const { result, unmount } = renderHook(() => useCamera(async () => stream));
    await act(() => result.current.start());
    expect(result.current.state).toEqual({ status: "on", stream });
    act(() => result.current.stop());
    expect(track.stop).toHaveBeenCalledTimes(1);
    await act(() => result.current.start());
    unmount();
    expect(track.stop).toHaveBeenCalledTimes(2);
  });

  it("releases a stream granted after unmount", async () => {
    const { stream, track } = fakeStream();
    let grant: (value: MediaStream) => void = () => {};
    const { result, unmount } = renderHook(() =>
      useCamera(() => new Promise<MediaStream>((resolve) => (grant = resolve))),
    );
    let pending: Promise<void> = Promise.resolve();
    act(() => {
      pending = result.current.start();
    });
    unmount();
    grant(stream);
    await pending;
    expect(track.stop).toHaveBeenCalled();
  });

  it("reports errors with a code", async () => {
    const { CameraError } = await import("@/lib/media/camera");
    const { result } = renderHook(() =>
      useCamera(async () => {
        throw new CameraError("denied");
      }),
    );
    await act(() => result.current.start());
    expect(result.current.state).toEqual({ status: "error", code: "denied" });
  });
});

describe("useClassroomShortcuts", () => {
  it("runs single-key shortcuts but not while typing or with modifiers", () => {
    const run = vi.fn();
    renderHook(() => useClassroomShortcuts([{ key: "m", label: "Mute", run }], true));
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "M" }));
    });
    expect(run).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "m", ctrlKey: true }));
    });
    const input = document.createElement("input");
    document.body.append(input);
    act(() => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "m", bubbles: true }));
    });
    input.remove();
    expect(run).toHaveBeenCalledTimes(1);
  });
});

describe("LiveClassroom", () => {
  it("wires controls, subtitles and shortcuts", async () => {
    const onControl = vi.fn();
    const onToggleMute = vi.fn();
    const onEnd = vi.fn();
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <LiveClassroom
          sessionId="s-1"
          avatar="three_d"
          snapshot={snapshot()}
          teacherName="Camille"
          syncLabel="Transcript saved"
          syncStatus="saved"
          warning={null}
          expressions={[]}
          subtitlesDefault
          canExplain={false}
          liveNotes={false}
          onToggleMute={onToggleMute}
          onInterrupt={vi.fn()}
          onControl={onControl}
          onEnd={onEnd}
        />
      </TooltipProvider>,
    );
    expect(screen.getByTestId("subtitles")).toHaveTextContent("Qu’avez-vous fait ?");
    // Examiner-style sessions have no Explain control.
    expect(screen.queryByRole("button", { name: "Explain" })).toBeNull();

    await user.click(screen.getByRole("button", { name: "Repeat" }));
    expect(onControl).toHaveBeenCalledWith("repeat_question");
    await user.keyboard("s");
    expect(onControl).toHaveBeenCalledWith("slow_down");
    await user.keyboard("m");
    expect(onToggleMute).toHaveBeenCalled();
    await user.keyboard("t");
    expect(screen.queryByTestId("subtitles")).toBeNull();
    await user.click(screen.getByRole("button", { name: "End lesson" }));
    expect(onEnd).toHaveBeenCalled();
  });

  it("disables Slower at the minimum speed", () => {
    render(
      <TooltipProvider>
        <LiveClassroom
          sessionId="s-1"
          avatar="three_d"
          snapshot={snapshot({ speechSpeed: 0.6 })}
          teacherName="Camille"
          syncLabel=""
          syncStatus="idle"
          warning={null}
          expressions={[]}
          subtitlesDefault={false}
          canExplain
          liveNotes={false}
          onToggleMute={vi.fn()}
          onInterrupt={vi.fn()}
          onControl={vi.fn()}
          onEnd={vi.fn()}
        />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Slower" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Explain" })).toBeInTheDocument();
  });
});
