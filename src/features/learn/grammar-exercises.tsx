"use client";

import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isCorrectTypedAnswer, scoreLabel } from "@/domain/answers";
import type { GrammarLessonContent } from "@/domain/materials";

import { ChoiceQuestion } from "./choice-question";

type Exercise = GrammarLessonContent["exercises"][number];
type Answer = string | number | null;

function isCorrect(exercise: Exercise, answer: Answer): boolean {
  if (exercise.type === "multiple_choice") return answer === exercise.answerIndex;
  return (
    typeof answer === "string" &&
    isCorrectTypedAnswer(answer, exercise.answer, exercise.acceptedAnswers)
  );
}

/** Grammar exercises checked on the device (practice, not stored). */
export function GrammarExercises({ exercises }: { exercises: readonly Exercise[] }) {
  const id = useId();
  const [answers, setAnswers] = useState<Answer[]>(() => exercises.map(() => null));
  const [checked, setChecked] = useState(false);
  const set = (index: number, value: Answer) =>
    setAnswers((current) => current.map((answer, i) => (i === index ? value : answer)));
  const correct = exercises.filter((exercise, index) =>
    isCorrect(exercise, answers[index] ?? null),
  ).length;

  return (
    <div className="space-y-6">
      {exercises.map((exercise, index) => {
        if (exercise.type === "multiple_choice") {
          return (
            <ChoiceQuestion
              key={`${index}-${exercise.promptFr}`}
              name={`${id}-g${index}`}
              index={index}
              prompt={exercise.promptFr}
              options={exercise.options}
              answerIndex={exercise.answerIndex}
              explanation={exercise.explanationEn}
              value={typeof answers[index] === "number" ? (answers[index] as number) : null}
              checked={checked}
              onChange={(value) => set(index, value)}
            />
          );
        }
        const value = typeof answers[index] === "string" ? (answers[index] as string) : "";
        const right = isCorrect(exercise, value);
        const inputId = `${id}-g${index}`;
        return (
          <div key={`${index}-${exercise.promptFr}`} className="space-y-2">
            <label htmlFor={inputId} className="block text-sm font-medium" lang="fr">
              {index + 1}. {exercise.promptFr}
            </label>
            <Input
              id={inputId}
              lang="fr"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={value}
              disabled={checked}
              onChange={(event) => set(index, event.target.value)}
              className="max-w-xs"
            />
            {checked ? (
              <p className="flex items-start gap-1.5 text-sm" role="status">
                {right ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                )}
                <span>
                  <span className="font-medium">
                    {right ? (
                      "Correct."
                    ) : (
                      <>
                        Answer: <span lang="fr">{exercise.answer}</span>.
                      </>
                    )}
                  </span>{" "}
                  <span className="text-muted-foreground">{exercise.explanationEn}</span>
                </span>
              </p>
            ) : null}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-3">
        {checked ? (
          <>
            <p className="font-semibold" role="status">
              {scoreLabel(correct, exercises.length)}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setChecked(false);
                setAnswers(exercises.map(() => null));
              }}
            >
              <RotateCcw /> Try again
            </Button>
          </>
        ) : (
          <Button onClick={() => setChecked(true)}>Check my answers</Button>
        )}
      </div>
    </div>
  );
}
