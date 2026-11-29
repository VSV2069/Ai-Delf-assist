import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { StoredCriterion } from "@/ai/exam/evaluation";
import { getExam } from "@/exams/catalog";
import type { ExamEvaluationView } from "@/server/exam-reports";

import { ExamReportView, StageTimingsCard } from "./exam-report-view";

const b1 = getExam("delf_b1");
const c2 = getExam("dalf_c2");

function criterion(overrides: Partial<StoredCriterion>): StoredCriterion {
  return {
    key: "lexique",
    label: "Vocabulary",
    officialLabel: "Lexique (étendue et maîtrise)",
    stageKey: null,
    status: "rated",
    levelIndex: 2,
    levelLabel: "B1",
    points: 3,
    maxPoints: 5,
    justification: "Adequate range.",
    evidence: ["plus écologique"],
    ...overrides,
  };
}

const evaluation = (
  criteria: StoredCriterion[],
  totalScore: number | null = null,
): ExamEvaluationView => ({
  criteria,
  totalScore,
  maxScore: 25,
  strengths: ["Clear reasons."],
  weaknesses: [],
  recommendations: ["Develop each idea."],
  analysisModel: "gpt-5.5",
  rubricVersion: "2026.11.1/exam-eval-2026.11.1",
  createdAt: "2026-11-29T10:00:00Z",
});

describe("ExamReportView", () => {
  it("shows a labelled partial estimate and never rates pronunciation", () => {
    render(
      <ExamReportView
        exam={b1}
        evaluation={evaluation([
          criterion({}),
          criterion({
            key: "phonologie",
            label: "Pronunciation",
            officialLabel: "Phonologie",
            status: "not_assessable",
            levelIndex: null,
            levelLabel: null,
            points: null,
            maxPoints: 4,
            justification: "",
            evidence: [],
          }),
        ])}
      />,
    );
    expect(screen.getByTestId("exam-score")).toHaveTextContent("3 / 5");
    expect(screen.getByText(/Partial practice estimate/)).toBeInTheDocument();
    const pronunciation = screen.getByText("Pronunciation").closest("li")!;
    expect(within(pronunciation).getByText("Not assessed")).toBeInTheDocument();
    expect(within(pronunciation).queryByText(/pts/)).not.toBeInTheDocument();
    expect(screen.getByText("plus écologique")).toHaveAttribute("lang", "fr");
    expect(screen.getByText("Nothing specific this time.")).toBeInTheDocument();
  });

  it("shows the full estimate only when every criterion was rated", () => {
    render(<ExamReportView exam={b1} evaluation={evaluation([criterion({})], 3)} />);
    expect(screen.getByTestId("exam-score")).toHaveTextContent("3 / 25");
  });

  it("says when quotes were checked but not kept", () => {
    render(<ExamReportView exam={b1} evaluation={evaluation([criterion({ evidence: [] })])} />);
    expect(screen.getByText(/quotes aren’t kept because transcripts are off/)).toBeInTheDocument();
  });

  it("shows levels only, without points, for a levels-only rubric", () => {
    render(
      <ExamReportView
        exam={c2}
        evaluation={evaluation([criterion({ points: null, maxPoints: null, levelLabel: "C2" })])}
      />,
    );
    expect(screen.getByTestId("exam-score")).toHaveTextContent("Performance levels only");
    expect(screen.queryByText(/pts/)).not.toBeInTheDocument();
  });

  it("lists tasks with their timings and marks tasks not reached", () => {
    render(
      <StageTimingsCard
        exam={b1}
        timings={[
          {
            stageKey: "entretien_dirige",
            startedAt: "2026-11-29T10:00:00.000Z",
            endedAt: "2026-11-29T10:02:30.000Z",
          },
        ]}
      />,
    );
    expect(screen.getByText("02:30")).toBeInTheDocument();
    expect(screen.getAllByText("Not reached")).toHaveLength(2);
  });
});
