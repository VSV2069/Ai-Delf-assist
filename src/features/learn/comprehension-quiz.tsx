"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { scoreLabel } from "@/domain/answers";
import type { ComprehensionQuestion } from "@/domain/materials";

import { ChoiceQuestion } from "./choice-question";

/** Comprehension questions, checked on the device (practice, not stored). */
export function ComprehensionQuiz({
  questions,
  onChecked,
}: {
  questions: readonly ComprehensionQuestion[];
  /** Called once the answers have been checked (e.g. to reveal a transcript). */
  onChecked?: () => void;
}) {
  const id = useId();
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const correct = questions.filter(
    (question, index) => answers[index] === question.answerIndex,
  ).length;
  const complete = answers.every((answer) => answer !== null);

  return (
    <div className="space-y-6">
      {questions.map((question, index) => (
        <ChoiceQuestion
          key={question.promptFr}
          name={`${id}-q${index}`}
          index={index}
          prompt={question.promptFr}
          options={question.options}
          answerIndex={question.answerIndex}
          explanation={question.explanationEn}
          value={answers[index] ?? null}
          checked={checked}
          onChange={(value) =>
            setAnswers((current) => current.map((answer, i) => (i === index ? value : answer)))
          }
        />
      ))}
      <div className="flex flex-wrap items-center gap-3">
        {checked ? (
          <>
            <p className="font-semibold" role="status">
              {scoreLabel(correct, questions.length)}
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setChecked(false);
                setAnswers(questions.map(() => null));
              }}
            >
              <RotateCcw /> Try again
            </Button>
          </>
        ) : (
          <Button
            onClick={() => {
              setChecked(true);
              onChecked?.();
            }}
            disabled={!complete}
          >
            Check my answers
          </Button>
        )}
        {!checked && !complete ? (
          <span className="text-xs text-muted-foreground">Answer every question first.</span>
        ) : null}
      </div>
    </div>
  );
}
