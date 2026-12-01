import { describe, expect, it } from "vitest";

import {
  buildFeedbackRequest,
  emptyReport,
  feedbackModelSchema,
  learnerWordCount,
  normalizeForMatch,
  reportMetricsSchema,
  ruleLabel,
  validateFeedback,
  type FeedbackInput,
  type FeedbackModelOutput,
} from "./learning-feedback";

const input: FeedbackInput = {
  level: "B1",
  targetLevel: "B2",
  mode: "friendly",
  activityTitle: "Raconter son week-end",
  supportLanguage: "en",
  turns: [
    { role: "teacher", text: "Qu’avez-vous fait ce week-end ?" },
    {
      role: "learner",
      text: "Samedi je suis allé au marché et j’ai acheté des pommes très bonnes.",
      lowConfidenceSpans: [{ start: 20, end: 22 }], // "au"
    },
    { role: "teacher", text: "Et dimanche ?" },
    // Confidence known, nothing unclear.
    {
      role: "learner",
      text: "Dimanche j’ai resté à la maison parce que il pleuvait.",
      lowConfidenceSpans: [],
    },
  ],
};

const dimension = (band: string, evidence: string[] = []) => ({
  band: band as "at_level",
  comment: "Comment.",
  evidence,
});

function output(overrides: Partial<FeedbackModelOutput> = {}): FeedbackModelOutput {
  return {
    summary: "Good narration of your weekend.",
    dimensions: {
      fluency: dimension("at_level", ["Samedi je suis allé au marché"]),
      grammar: dimension("below_level", ["j'ai resté à la maison"]),
      vocabulary: dimension("at_level", ["Something the learner never said"]),
      coherence: dimension("above_level", ["parce que il pleuvait"]),
      interaction: dimension("insufficient_evidence"),
    },
    strengths: ["Clear chronology", "Good use of connectors"],
    improvements: ["Auxiliary être with rester"],
    corrections: [
      {
        original: "j’ai resté",
        corrected: "je suis resté(e)",
        explanation: "Rester uses être in the passé composé.",
        category: "conjugation",
        ruleKey: "passe_compose.auxiliary_etre",
        severity: 2,
        confidence: 0.95,
      },
      {
        original: "parce que il",
        corrected: "parce qu’il",
        explanation: "Elision before a vowel.",
        category: "grammar",
        ruleKey: "invented.rule",
        severity: 1,
        confidence: 0.9,
      },
      {
        original: "au marché",
        corrected: "le marché",
        explanation: "Misheard words must never be corrected.",
        category: "grammar",
        ruleKey: "articles.contracted",
        severity: 2,
        confidence: 0.9,
      },
      {
        original: "des pommes très bonnes",
        corrected: "de très bonnes pommes",
        explanation: "Low confidence.",
        category: "syntax",
        ruleKey: "adjectives.position",
        severity: 1,
        confidence: 0.4,
      },
      {
        original: "je mange",
        corrected: "j’ai mangé",
        explanation: "Not in the transcript.",
        category: "conjugation",
        ruleKey: "present.irregular_verbs",
        severity: 2,
        confidence: 0.9,
      },
    ],
    vocabulary: [
      {
        word: "faire la grasse matinée",
        meaning: "to sleep in",
        example: "Dimanche, j’ai fait la grasse matinée.",
      },
    ],
    nextFocus: { ruleKey: "passe_compose.auxiliary_etre", reason: "It came up twice." },
    ...overrides,
  };
}

describe("buildFeedbackRequest", () => {
  it("matches the reviewed reference prompt", () => {
    expect(buildFeedbackRequest(input)).toMatchSnapshot();
  });

  it("marks words the recogniser was unsure about and numbers learner turns", () => {
    const { input: body } = buildFeedbackRequest(input);
    expect(body).toContain("L1: Samedi je suis allé ⟦au⟧ marché");
    expect(body).toContain("L2: Dimanche j’ai resté");
    expect(body).toContain("T: Et dimanche ?");
  });

  it("asks for French explanations when the support language is French", () => {
    expect(buildFeedbackRequest({ ...input, supportLanguage: "fr" }).instructions).toContain(
      "in simple French",
    );
  });
});

describe("validateFeedback", () => {
  const report = validateFeedback(output(), input, { evidenceStored: true });

  it("keeps only quotes that the learner actually said (typography-insensitive)", () => {
    expect(report.metrics.dimensions.grammar.evidence).toEqual(["j'ai resté à la maison"]);
    expect(report.metrics.dimensions.fluency.evidence).toEqual(["Samedi je suis allé au marché"]);
  });

  it("downgrades a rating without real evidence to insufficient evidence", () => {
    expect(report.metrics.dimensions.vocabulary).toEqual({
      band: "insufficient_evidence",
      comment: "",
      evidence: [],
    });
    expect(report.metrics.dimensions.coherence.band).toBe("above_level");
  });

  it("never reports misheard, unsure or invented corrections", () => {
    expect(report.corrections.map((correction) => correction.original)).toEqual([
      "j’ai resté",
      "parce que il",
    ]);
  });

  it("normalises unknown rule keys and keeps known ones", () => {
    expect(report.corrections.map((correction) => correction.ruleKey)).toEqual([
      "passe_compose.auxiliary_etre",
      "other.grammar",
    ]);
    expect(report.recommendedNext).toEqual({
      ruleKey: "passe_compose.auxiliary_etre",
      reason: "It came up twice.",
    });
  });

  it("never rates pronunciation from text", () => {
    expect(report.metrics.pronunciation).toBe("not_assessed");
  });

  it("does not keep quotes when transcripts are off", () => {
    const private_ = validateFeedback(output(), input, { evidenceStored: false });
    expect(private_.metrics.dimensions.grammar).toMatchObject({
      band: "below_level",
      evidence: [],
    });
    expect(private_.metrics.evidenceStored).toBe(false);
  });

  it("clamps severity and confidence and deduplicates corrections", () => {
    const duplicated = output({
      corrections: [
        { ...output().corrections[0]!, severity: 7, confidence: 1.4 },
        { ...output().corrections[0]!, original: "J’AI RESTÉ" },
      ],
    });
    const result = validateFeedback(duplicated, input, { evidenceStored: true });
    expect(result.corrections).toHaveLength(1);
    expect(result.corrections[0]).toMatchObject({ severity: 3, confidence: 1 });
  });

  it("produces metrics that match the stored schema", () => {
    expect(reportMetricsSchema.parse(report.metrics)).toEqual(report.metrics);
    expect(feedbackModelSchema.parse(output())).toBeTruthy();
  });
});

describe("helpers", () => {
  it("counts learner words only", () => {
    expect(learnerWordCount(input.turns)).toBe(23);
  });

  it("builds an honest empty report", () => {
    const empty = emptyReport(input, { evidenceStored: true });
    expect(empty.summary).toMatch(/didn’t speak enough/);
    expect(
      Object.values(empty.metrics.dimensions).every((d) => d.band === "insufficient_evidence"),
    ).toBe(true);
    expect(reportMetricsSchema.parse(empty.metrics)).toBeTruthy();
  });

  it("normalises typography for matching", () => {
    expect(normalizeForMatch("J’ai  « vu » !")).toBe("j'ai vu !");
  });

  it("labels rule keys", () => {
    expect(ruleLabel("passe_compose.auxiliary_etre")).toBe("Passé composé — être or avoir");
    expect(ruleLabel("other.grammar")).toBe("Grammar");
  });
});

describe("unknown recognition confidence", () => {
  it("never turns a turn without logprobs into a mistake, but keeps it as evidence", () => {
    const unknown: FeedbackInput = {
      ...input,
      turns: input.turns.map((turn, index) =>
        index === 3 ? { role: "learner", text: turn.text } : turn,
      ),
    };
    expect(buildFeedbackRequest(unknown).input).toContain("L2 [unverified]: Dimanche");
    const report = validateFeedback(output(), unknown, { evidenceStored: true });
    expect(report.corrections).toEqual([]);
    expect(report.metrics.dimensions.grammar.evidence).toEqual(["j'ai resté à la maison"]);
  });
  it("with a provider that never gives confidence (Gemini), reports verbatim multi-word mistakes, labelled", () => {
    const gemini: FeedbackInput = {
      ...input,
      turns: input.turns.map((turn) =>
        turn.role === "learner" ? { role: "learner", text: turn.text } : turn,
      ),
    };
    const report = validateFeedback(output(), gemini, {
      evidenceStored: true,
      unverifiedTranscript: true,
    });
    const originals = report.corrections.map((correction) => correction.original);
    // Real phrases the learner said are corrected…
    expect(originals).toContain("j’ai resté");
    expect(originals).toContain("parce que il");
    // …invented ones never are.
    expect(originals).not.toContain("je mange");
    expect(report.metrics.transcriptConfidence).toBe("unverified");
    // Without the option, unknown confidence still never yields mistakes.
    expect(validateFeedback(output(), gemini, { evidenceStored: true }).corrections).toEqual([]);
  });
});
