import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getExam } from "@/exams";

import { ExamCard } from "./exam-card";
import { ExamRubric, ExamStages, VerificationNotice } from "./exam-format";
import { ExamHistory } from "./exam-history";

describe("Exam Center components", () => {
  it("summarises an exam on its card", () => {
    render(<ExamCard exam={getExam("delf_b1")} recommended />);
    expect(screen.getByText("DELF B1")).toBeInTheDocument();
    expect(screen.getByText("Your target")).toBeInTheDocument();
    expect(screen.getByText(/Speaking: 12–15 min/)).toBeInTheDocument();
    expect(screen.getByText(/Preparation: 10 min/)).toBeInTheDocument();
    expect(screen.getByText(/3 tasks · scored \/25/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /See the format of the DELF B1/ })).toHaveAttribute(
      "href",
      "/exams/delf_b1",
    );
  });

  it("explains the stages, preparation and examiner behaviour", () => {
    render(<ExamStages exam={getExam("delf_b1")} />);
    expect(screen.getByText("Task 1 — Guided interview")).toBeInTheDocument();
    expect(screen.getByText("Task 3 — Expressing a point of view")).toBeInTheDocument();
    expect(screen.getByText(/You prepare task 3 and may take notes/)).toBeInTheDocument();
    expect(screen.getByText(/plays a character in the situation/)).toBeInTheDocument();
    expect(screen.getAllByText(/no hints, no corrections/).length).toBeGreaterThan(0);
  });

  it("shows points and flags every unverified criterion", () => {
    render(<ExamRubric exam={getExam("delf_b1")} />);
    const table = screen.getByRole("table", { name: /Scoring criteria for the DELF B1/ });
    expect(within(table).getAllByText("Unverified")).toHaveLength(6);
    expect(within(table).getAllByText("B1+ · 4").length).toBeGreaterThan(0);
    expect(within(table).getByText("B1+ · 5")).toBeInTheDocument();
    expect(screen.getByText(/below 5\/25 on this test is eliminatory/)).toBeInTheDocument();
  });

  it("gives levels only (no invented points) for C2", () => {
    render(<ExamRubric exam={getExam("dalf_c2")} />);
    expect(screen.getByText(/no total/)).toBeInTheDocument();
    expect(screen.queryByText(/ · \d/)).toBeNull();
  });

  it("warns that the format is not yet verified", () => {
    render(<VerificationNotice exam={getExam("delf_b2")} />);
    expect(screen.getByText(/not yet checked against the official documents/)).toBeInTheDocument();
    expect(screen.getByText(/5 × 5 split is UNVERIFIED/)).toBeInTheDocument();
  });

  it("lists simulations with scores and an empty state", () => {
    const { rerender } = render(<ExamHistory attempts={[]} />);
    expect(screen.getByText("No simulations yet")).toBeInTheDocument();
    rerender(
      <ExamHistory
        attempts={[
          {
            id: "a1",
            sessionId: "s1",
            code: "delf_b1",
            status: "completed",
            startedAt: "2026-11-29T10:00:00Z",
            completedAt: "2026-11-29T10:20:00Z",
            totalScore: 17.5,
            maxScore: 25,
          },
        ]}
      />,
    );
    expect(screen.getByText("17.5/25")).toBeInTheDocument();
    expect(screen.getByText("Completed")).toBeInTheDocument();
  });
});
