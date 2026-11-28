import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { TranscriptTurn } from "@/lib/realtime/transcript";

import { segmentByConfidence, TranscriptPanel } from "./transcript-panel";

const base: TranscriptTurn = {
  id: "t",
  role: "teacher",
  text: "",
  status: "final",
  responseId: null,
  audioStartMs: null,
  audioEndMs: null,
  confidence: null,
};

describe("segmentByConfidence", () => {
  it("splits text around uncertain spans", () => {
    expect(
      segmentByConfidence("Je suis allé au marché", [
        { start: 13, end: 15, text: "au", confidence: 0.2 },
      ]),
    ).toEqual([
      { text: "Je suis allé ", uncertain: false },
      { text: "au", uncertain: true },
      { text: " marché", uncertain: false },
    ]);
  });

  it("clamps spans that do not match the text", () => {
    expect(segmentByConfidence("Oui", [{ start: 2, end: 40, text: "x", confidence: 0.1 }])).toEqual(
      [
        { text: "Ou", uncertain: false },
        { text: "i", uncertain: true },
      ],
    );
    expect(segmentByConfidence("Oui", [])).toEqual([{ text: "Oui", uncertain: false }]);
  });
});

describe("TranscriptPanel", () => {
  const turns: TranscriptTurn[] = [
    { ...base, id: "t1", text: "Bonjour Marie !" },
    {
      ...base,
      id: "l1",
      role: "learner",
      text: "Je suis allé au marché",
      confidence: {
        average: 0.8,
        words: [],
        lowConfidenceSpans: [{ start: 13, end: 15, text: "au", confidence: 0.2 }],
      },
    },
    { ...base, id: "t2", text: "Très bien ! Qu’est-ce que", status: "interrupted" },
    { ...base, id: "l2", role: "learner", text: "J’ai acheté", status: "transcribing" },
    { ...base, id: "l3", role: "learner", text: "", status: "failed" },
  ];

  it("shows finished turns in a log and marks uncertain words for assistive tech", () => {
    render(<TranscriptPanel turns={turns} teacherName="Camille" />);
    const log = screen.getByRole("log", { name: "Lesson transcript" });
    expect(log).toHaveTextContent("Bonjour Marie !");
    expect(log).toHaveTextContent("au (not heard clearly)");
    expect(log).toHaveTextContent("Camille · interrupted");
    expect(log).toHaveTextContent("Couldn’t transcribe this turn.");
    // Streaming text is shown, but outside the announced log.
    expect(log).not.toHaveTextContent("J’ai acheté");
    expect(screen.getByText("J’ai acheté")).toBeInTheDocument();
    expect(screen.getByText("You · transcribing…")).toBeInTheDocument();
  });

  it("has an empty state", () => {
    render(<TranscriptPanel turns={[]} teacherName="Camille" />);
    expect(screen.getByText("The conversation will appear here.")).toBeInTheDocument();
  });
});
