import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ReportView as Report } from "@/server/reports";

import { ReportView } from "./report-view";
import { requestReport } from "./request-report";

const report: Report = {
  summary: "Nice storytelling about your weekend.",
  strengths: ["Clear chronology"],
  improvements: ["Auxiliary être with rester"],
  recommendedNext: { ruleKey: "passe_compose.auxiliary_etre", reason: "It came up twice." },
  analysisModel: "gpt-5.5",
  createdAt: "2026-11-29T10:00:00Z",
  metrics: {
    version: 1,
    dimensions: {
      fluency: { band: "at_level", comment: "Smooth.", evidence: ["je regardais un film"] },
      grammar: { band: "below_level", comment: "Auxiliary.", evidence: ["j'ai resté"] },
      vocabulary: { band: "above_level", comment: "Rich.", evidence: ["pleuvait"] },
      coherence: { band: "at_level", comment: "", evidence: ["parce que"] },
      interaction: { band: "insufficient_evidence", comment: "", evidence: [] },
    },
    pronunciation: "not_assessed",
    corrections: [
      {
        original: "j’ai resté",
        corrected: "je suis resté(e)",
        explanation: "Rester uses être.",
        category: "conjugation",
        ruleKey: "passe_compose.auxiliary_etre",
        severity: 2,
        confidence: 0.9,
      },
    ],
    vocabulary: [
      { word: "la grasse matinée", meaning: "a lie-in", example: "J’ai fait la grasse matinée." },
    ],
    evidenceStored: true,
    learnerWords: 40,
  },
};

describe("ReportView", () => {
  it("shows bands with quotes, corrections, vocabulary and the disclaimer", () => {
    render(<ReportView report={report} analytics={null} level="B1" />);
    expect(screen.getByText("Skills compared with B1")).toBeInTheDocument();
    expect(screen.getByText("Keep working on it")).toBeInTheDocument();
    expect(screen.getByText("Not enough to judge")).toBeInTheDocument();
    expect(screen.getByText("je regardais un film")).toBeInTheDocument();
    expect(screen.getByText("je suis resté(e)")).toBeInTheDocument();
    expect(screen.getAllByText("Passé composé — être or avoir").length).toBeGreaterThan(0);
    expect(screen.getByText("la grasse matinée")).toBeInTheDocument();
    expect(screen.getByText("Not assessed")).toBeInTheDocument();
    expect(screen.getByText(/not an official DELF or DALF result/)).toBeInTheDocument();
    expect(screen.getByText("No speaking statistics for this session.")).toBeInTheDocument();
  });

  it("shows speaking statistics and explains missing quotes when transcripts are off", () => {
    render(
      <ReportView
        report={{ ...report, metrics: { ...report.metrics, evidenceStored: false } }}
        analytics={{
          studentSpeakingMs: 125_000,
          teacherSpeakingMs: 90_000,
          studentTurns: 8,
          wordsSpoken: 180,
          wordsPerMinute: 86.4,
          longPauseCount: 2,
          longestPauseMs: 5200,
          avgResponseLatencyMs: 1800,
          nudgesGiven: 1,
        }}
        level="B1"
      />,
    );
    expect(screen.getByText(/doesn’t quote what you said/)).toBeInTheDocument();
    const speaking = screen.getByText("Your speaking").closest('[data-slot="card"]') as HTMLElement;
    expect(within(speaking).getByText("180")).toBeInTheDocument();
    expect(within(speaking).getByText("86.4")).toBeInTheDocument();
    expect(within(speaking).getByText("1.8 s")).toBeInTheDocument();
  });
});

describe("camera observations", () => {
  const analytics = {
    studentSpeakingMs: 60_000,
    teacherSpeakingMs: 30_000,
    studentTurns: 5,
    wordsSpoken: 80,
    wordsPerMinute: 80,
    longPauseCount: 0,
    longestPauseMs: null,
    avgResponseLatencyMs: null,
    nudgesGiven: 0,
  };

  it("shows neutral sentences only when a summary was stored", () => {
    const { rerender } = render(<ReportView report={report} analytics={analytics} level="B1" />);
    expect(screen.queryByText("Camera observations")).not.toBeInTheDocument();
    rerender(
      <ReportView
        report={report}
        analytics={{
          ...analytics,
          visionObservations: {
            version: 1,
            measuredSeconds: 300,
            inFramePercent: 70,
            partlyOutPercent: 5,
            awayFromScreenPercent: 10,
            mouthMovementWhileSpeakingPercent: null,
          },
        }}
        level="B1"
      />,
    );
    expect(screen.getByText("Camera observations")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Your face was outside the camera frame for about 30 % of the measured time.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/never feelings or personality, and never used for any score/),
    ).toBeInTheDocument();
  });
});

describe("requestReport", () => {
  it("posts turns only when given and maps errors to safe messages", async () => {
    const ok = vi.fn(async () => new Response("{}", { status: 201 }));
    await expect(requestReport("s1", undefined, ok)).resolves.toEqual({ ok: true });
    expect(ok).toHaveBeenCalledWith(
      "/api/sessions/s1/evaluate",
      expect.objectContaining({ body: "{}" }),
    );

    const missing = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            error: {
              code: "NOT_CONFIGURED",
              message: "x",
              details: { missing: ["SUPABASE_SECRET_KEY"] },
            },
          }),
          { status: 503 },
        ),
    );
    expect(await requestReport("s1", [{ role: "learner", text: "Bonjour" }], missing)).toEqual({
      ok: false,
      message: "Reports are not configured on this deployment yet (missing SUPABASE_SECRET_KEY).",
    });
    const offline = vi.fn(async () => {
      throw new TypeError("offline");
    });
    expect(await requestReport("s1", undefined, offline)).toMatchObject({ ok: false });
  });
});
