import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ClassroomDemo } from "./classroom-demo";
import type { DemoStep } from "./demo-script";

const SCRIPT: DemoStep[] = [
  {
    id: "a",
    speaker: "teacher",
    text: "Bonjour ! Comment allez-vous ?",
    holdMs: 1000,
    metrics: { speakingSeconds: 0, wordsPerMinute: null, longPauses: 0 },
  },
  {
    id: "b",
    speaker: "student",
    text: "Je suis allé au cinéma.",
    holdMs: 1000,
    insights: [{ type: "strength", label: "Well done", note: "Correct auxiliary." }],
    metrics: { speakingSeconds: 4, wordsPerMinute: 90, longPauses: 0 },
  },
];

function transcriptItems() {
  return within(screen.getByTestId("demo-transcript")).queryAllByText(/Bonjour|cinéma/);
}

describe("ClassroomDemo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is always labelled as a scripted demo, not a live session", () => {
    render(<ClassroomDemo script={SCRIPT} />);
    expect(screen.getByText("Scripted demo")).toBeInTheDocument();
    expect(screen.getByText(/not a live AI session/i)).toBeInTheDocument();
    expect(screen.getByText(/Illustrated teacher · demo/)).toBeInTheDocument();
  });

  it("plays, pauses and replays the script", () => {
    render(<ClassroomDemo script={SCRIPT} />);
    expect(transcriptItems()).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Play demo" }));
    act(() => vi.advanceTimersByTime(800));
    expect(transcriptItems()).toHaveLength(1);
    expect(screen.getByTestId("demo-status")).toHaveTextContent("Camille is speaking");

    fireEvent.click(screen.getByRole("button", { name: "Pause demo" }));
    act(() => vi.advanceTimersByTime(5000));
    expect(transcriptItems()).toHaveLength(1);
    expect(screen.getByTestId("demo-status")).toHaveTextContent("Paused");

    fireEvent.click(screen.getByRole("button", { name: "Play demo" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(transcriptItems()).toHaveLength(2);
    expect(screen.getByTestId("demo-insights")).toHaveTextContent("Well done");
    expect(screen.getByTestId("demo-metrics")).toHaveTextContent("90");
    expect(screen.getByTestId("demo-status")).toHaveTextContent("Demo finished");

    fireEvent.click(screen.getByRole("button", { name: "Restart demo" }));
    expect(transcriptItems()).toHaveLength(0);
  });

  it("toggles subtitles", () => {
    render(<ClassroomDemo script={SCRIPT} />);
    fireEvent.click(screen.getByRole("button", { name: "Play demo" }));
    act(() => vi.advanceTimersByTime(800));
    expect(screen.getByTestId("demo-caption")).toHaveTextContent("Bonjour");
    fireEvent.click(screen.getByRole("button", { name: "Hide subtitles" }));
    expect(screen.queryByTestId("demo-caption")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show subtitles" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("shows the whole conversation at once when reduced motion is preferred", () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as unknown as typeof window.matchMedia;
    try {
      render(<ClassroomDemo script={SCRIPT} />);
      expect(transcriptItems()).toHaveLength(2);
      expect(screen.getByRole("button", { name: "Replay demo" })).toBeInTheDocument();
    } finally {
      window.matchMedia = original;
    }
  });
});
