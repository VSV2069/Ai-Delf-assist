import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("./actions", () => ({
  finishExamAction: vi.fn(async () => ({
    ok: true,
    data: { status: "abandoned", durationSeconds: null },
  })),
  markExamLiveAction: vi.fn(async () => ({ ok: true })),
  startExamAction: vi.fn(),
}));

const { ExamRunner } = await import("./exam-runner");

const base = {
  session: {
    id: "6f9619ff-8b86-4d11-b42d-00c04fc964ff",
    kind: "exam" as const,
    mode: "examiner" as const,
    level: "B1",
    status: "created" as const,
    materialId: null,
    topic: null,
    focusRuleKey: null,
    startedAt: null,
    endedAt: null,
    durationSeconds: null,
  },
  attemptStatus: "in_progress" as const,
  code: "delf_b1" as const,
  scenarioTitle: "The flatmate's dog — remote work",
  materials: {
    entretien_dirige: null,
    exercice_interaction: {
      type: "role_play" as const,
      situationFr: "Vous partagez un appartement avec un colocataire et il veut un chien.",
      situationEn: "Flat share.",
      goalsEn: ["Disagree politely"],
    },
    point_de_vue: {
      type: "document" as const,
      title: "Le télétravail",
      body: "Texte du document.",
      sourceLabel: "Original practice text",
      taskFr: "Présentez votre opinion.",
    },
  },
  teacherAvailable: true,
};

function renderRunner(overrides: Partial<typeof base> = {}) {
  return render(
    <ExamRunner
      data={{ ...base, ...overrides }}
      avatar="three_d"
      storeTranscripts
      supportLanguage="en"
    />,
  );
}

describe("ExamRunner", () => {
  it("briefs the candidate, then shows the preparation document and local notes", async () => {
    const user = userEvent.setup();
    renderRunner();
    expect(screen.getByRole("heading", { name: "DELF B1 — speaking test" })).toBeInTheDocument();
    expect(screen.getByText(/no hints, no corrections/)).toBeInTheDocument();
    expect(screen.getByText(/notes stay on this device/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Start preparation" }));
    expect(screen.getByRole("heading", { name: "Preparation" })).toBeInTheDocument();
    expect(screen.getByText("Le télétravail")).toBeInTheDocument();
    // The role-play card belongs to task 2 and is not shown during preparation.
    expect(screen.queryByText(/colocataire/)).toBeNull();
    expect(screen.getByLabelText("Preparation notes")).toBeInTheDocument();
    expect(screen.getByLabelText(/Preparation time left 10:00/)).toBeInTheDocument();
  });

  it("says plainly when the examiner is not configured", () => {
    renderRunner({ teacherAvailable: false });
    expect(
      screen.getByText("The AI examiner isn’t available on this deployment"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Start preparation" })).toBeNull();
  });

  it("does not resume a timed exam after a reload", () => {
    renderRunner({ session: { ...base.session, status: "active" } as never });
    expect(screen.getByText("This simulation was interrupted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close this attempt" })).toBeInTheDocument();
  });

  it("shows ended simulations as ended", () => {
    renderRunner({ attemptStatus: "completed" as never });
    expect(screen.getByText("This simulation has ended")).toBeInTheDocument();
  });
});
