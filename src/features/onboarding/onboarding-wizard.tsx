"use client";

import { ArrowLeft, ArrowRight, CircleAlert, Pencil } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioCards, type RadioCardOption } from "@/components/ui/radio-cards";
import { CEFR_LEVEL_INFO, CEFR_LEVELS, cefrRank, type CefrLevel } from "@/domain/cefr";
import {
  CONVERSATION_STYLE_LABELS,
  CONVERSATION_STYLES,
  LEARNING_INTENSITIES,
  LEARNING_INTENSITY_INFO,
  LEARNING_OBJECTIVE_LABELS,
  LEARNING_OBJECTIVES,
  MAIN_DIFFICULTIES,
  MAIN_DIFFICULTY_LABELS,
  type ConversationStyle,
  type LearningIntensity,
  type LearningObjective,
  type MainDifficulty,
} from "@/domain/learning";
import {
  examFamilyHint,
  isExamObjective,
  isoDateDaysFromToday,
  suggestedTargetLevel,
} from "@/domain/onboarding";

import { saveLearningProfileAction } from "./actions";

interface Answers {
  currentLevel?: CefrLevel;
  targetLevel?: CefrLevel;
  objective?: LearningObjective;
  targetExamDate?: string;
  intensity?: LearningIntensity;
  mainDifficulty?: MainDifficulty;
  conversationStyle?: ConversationStyle;
}

const STEPS = [
  "currentLevel",
  "targetLevel",
  "objective",
  "intensity",
  "mainDifficulty",
  "conversationStyle",
  "review",
] as const;
type StepId = (typeof STEPS)[number];

const STEP_TITLES: Record<StepId, { title: string; help: string }> = {
  currentLevel: {
    title: "What is your French level today?",
    help: "Pick the description that feels comfortable rather than ambitious. You can change it at any time.",
  },
  targetLevel: {
    title: "Which level do you want to reach?",
    help: "Your teacher will gradually stretch you towards it.",
  },
  objective: {
    title: "What is your main goal?",
    help: "It shapes the topics and the kind of practice you get.",
  },
  intensity: {
    title: "How much do you want to practise?",
    help: "A realistic rhythm beats an ambitious one you can’t keep.",
  },
  mainDifficulty: {
    title: "What do you find hardest?",
    help: "Your teacher pays extra attention to it from the first session.",
  },
  conversationStyle: {
    title: "Which conversations do you prefer?",
    help: "Choose the register you want to practise most.",
  },
  review: {
    title: "Ready to meet your teacher?",
    help: "Check your answers. Everything can be changed later in Settings.",
  },
};

function levelOptions(minimum?: CefrLevel): RadioCardOption<CefrLevel>[] {
  return CEFR_LEVELS.filter((level) => !minimum || cefrRank(level) >= cefrRank(minimum)).map(
    (level) => ({
      value: level,
      title: `${level} · ${CEFR_LEVEL_INFO[level].name}`,
      description: CEFR_LEVEL_INFO[level].canDo[0],
      aside: <Badge variant="secondary">{CEFR_LEVEL_INFO[level].diploma}</Badge>,
    }),
  );
}

export function OnboardingWizard({ firstName }: { firstName: string }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const step = STEPS[stepIndex]!;
  const isReview = step === "review";

  // Move focus to the new question so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [stepIndex]);

  const update = (patch: Partial<Answers>) => setAnswers((current) => ({ ...current, ...patch }));

  const answered = (() => {
    switch (step) {
      case "currentLevel":
        return Boolean(answers.currentLevel);
      case "targetLevel":
        return Boolean(answers.targetLevel);
      case "objective":
        return Boolean(answers.objective);
      case "intensity":
        return Boolean(answers.intensity);
      case "mainDifficulty":
        return Boolean(answers.mainDifficulty);
      case "conversationStyle":
        return Boolean(answers.conversationStyle);
      case "review":
        return true;
    }
  })();

  const goTo = (index: number) => {
    setError(null);
    setStepIndex(Math.max(0, Math.min(STEPS.length - 1, index)));
  };

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await saveLearningProfileAction(
        { ...answers, targetExamDate: answers.targetExamDate || undefined },
        "onboarding",
      );
      if (result && !result.ok) setError(result.message);
    });
  };

  const { title, help } = STEP_TITLES[step];
  const hint =
    answers.objective && answers.targetLevel
      ? examFamilyHint(answers.objective, answers.targetLevel)
      : null;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {isReview ? "Last step" : `Step ${stepIndex + 1} of ${STEPS.length - 1}`}
          </span>
          {stepIndex === 0 ? (
            <span className="text-muted-foreground" lang="fr">
              Enchanté, {firstName} !
            </span>
          ) : null}
        </div>
        <Progress value={(stepIndex / (STEPS.length - 1)) * 100} aria-label="Onboarding progress" />
      </div>

      <div className="space-y-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-display-md text-balance outline-none"
          aria-live="polite"
        >
          {title}
        </h1>
        <p id="step-help" className="text-sm text-pretty text-muted-foreground">
          {help}
        </p>
      </div>

      {step === "currentLevel" ? (
        <RadioCards
          label={title}
          aria-describedby="step-help"
          options={levelOptions()}
          value={answers.currentLevel}
          onValueChange={(level) =>
            update({
              currentLevel: level,
              targetLevel:
                answers.targetLevel && cefrRank(answers.targetLevel) >= cefrRank(level)
                  ? answers.targetLevel
                  : suggestedTargetLevel(level),
            })
          }
        />
      ) : null}

      {step === "targetLevel" ? (
        <RadioCards
          label={title}
          aria-describedby="step-help"
          options={levelOptions(answers.currentLevel)}
          value={answers.targetLevel}
          onValueChange={(level) => update({ targetLevel: level })}
        />
      ) : null}

      {step === "objective" ? (
        <div className="space-y-5">
          <RadioCards
            label={title}
            aria-describedby="step-help"
            options={LEARNING_OBJECTIVES.map((objective) => ({
              value: objective,
              title: LEARNING_OBJECTIVE_LABELS[objective],
            }))}
            value={answers.objective}
            onValueChange={(objective) =>
              update({
                objective,
                targetExamDate: isExamObjective(objective) ? answers.targetExamDate : undefined,
              })
            }
          />
          {answers.objective && isExamObjective(answers.objective) ? (
            <div className="max-w-xs space-y-2">
              <Label htmlFor="exam-date">Exam date (optional)</Label>
              <Input
                id="exam-date"
                type="date"
                min={isoDateDaysFromToday(0)}
                value={answers.targetExamDate ?? ""}
                onChange={(event) => update({ targetExamDate: event.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                We’ll pace your preparation to the date.
              </p>
            </div>
          ) : null}
          {hint ? (
            <Alert variant="info">
              <CircleAlert />
              <AlertDescription className="text-foreground">{hint}</AlertDescription>
            </Alert>
          ) : null}
        </div>
      ) : null}

      {step === "intensity" ? (
        <RadioCards
          label={title}
          aria-describedby="step-help"
          columns={3}
          options={LEARNING_INTENSITIES.map((intensity) => ({
            value: intensity,
            title: LEARNING_INTENSITY_INFO[intensity].label,
            description: LEARNING_INTENSITY_INFO[intensity].description,
          }))}
          value={answers.intensity}
          onValueChange={(intensity) => update({ intensity })}
        />
      ) : null}

      {step === "mainDifficulty" ? (
        <RadioCards
          label={title}
          aria-describedby="step-help"
          options={MAIN_DIFFICULTIES.map((difficulty) => ({
            value: difficulty,
            title: MAIN_DIFFICULTY_LABELS[difficulty],
          }))}
          value={answers.mainDifficulty}
          onValueChange={(mainDifficulty) => update({ mainDifficulty })}
        />
      ) : null}

      {step === "conversationStyle" ? (
        <RadioCards
          label={title}
          aria-describedby="step-help"
          columns={1}
          options={CONVERSATION_STYLES.map((style) => ({
            value: style,
            title: CONVERSATION_STYLE_LABELS[style],
          }))}
          value={answers.conversationStyle}
          onValueChange={(conversationStyle) => update({ conversationStyle })}
        />
      ) : null}

      {isReview ? <Review answers={answers} onEdit={goTo} /> : null}

      {error ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription className="text-foreground">{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex items-center justify-between gap-3 border-t pt-6">
        <Button
          variant="ghost"
          onClick={() => goTo(stepIndex - 1)}
          disabled={stepIndex === 0 || pending}
        >
          <ArrowLeft /> Back
        </Button>
        {isReview ? (
          <Button size="lg" variant="brand" onClick={submit} loading={pending}>
            Save and continue
          </Button>
        ) : (
          <Button size="lg" onClick={() => goTo(stepIndex + 1)} disabled={!answered}>
            Continue <ArrowRight />
          </Button>
        )}
      </div>
    </div>
  );
}

function Review({ answers, onEdit }: { answers: Answers; onEdit: (index: number) => void }) {
  const rows: { label: string; value: string | undefined; step: StepId }[] = [
    {
      label: "Current level",
      value: answers.currentLevel
        ? `${answers.currentLevel} · ${CEFR_LEVEL_INFO[answers.currentLevel].name}`
        : undefined,
      step: "currentLevel",
    },
    { label: "Target level", value: answers.targetLevel, step: "targetLevel" },
    {
      label: "Goal",
      value: answers.objective
        ? `${LEARNING_OBJECTIVE_LABELS[answers.objective]}${answers.targetExamDate ? ` · ${answers.targetExamDate}` : ""}`
        : undefined,
      step: "objective",
    },
    {
      label: "Practice rhythm",
      value: answers.intensity ? LEARNING_INTENSITY_INFO[answers.intensity].description : undefined,
      step: "intensity",
    },
    {
      label: "Hardest for you",
      value: answers.mainDifficulty ? MAIN_DIFFICULTY_LABELS[answers.mainDifficulty] : undefined,
      step: "mainDifficulty",
    },
    {
      label: "Conversation style",
      value: answers.conversationStyle
        ? CONVERSATION_STYLE_LABELS[answers.conversationStyle]
        : undefined,
      step: "conversationStyle",
    },
  ];

  return (
    <dl className="divide-y rounded-2xl border bg-card shadow-soft">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd className="mt-0.5 font-medium text-pretty">{row.value ?? "—"}</dd>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(STEPS.indexOf(row.step))}
            aria-label={`Edit ${row.label.toLowerCase()}`}
          >
            <Pencil /> Edit
          </Button>
        </div>
      ))}
    </dl>
  );
}
