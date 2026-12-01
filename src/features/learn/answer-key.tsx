import { Eye, KeyRound } from "lucide-react";

import type { ComprehensionQuestion } from "@/domain/materials";

const LETTERS = ["A", "B", "C", "D", "E"];

/**
 * The answer key at the end of a reading or listening test: closed until the
 * learner opens it (native <details>, so it works without JavaScript and is
 * announced as a disclosure by screen readers). The listening transcript stays
 * where it was: revealed by the quiz once the learner checks their answers.
 */
export function AnswerKey({ questions }: { questions: readonly ComprehensionQuestion[] }) {
  return (
    <details className="group rounded-2xl border bg-card p-4" data-testid="answer-key">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <KeyRound className="size-4 text-brand" aria-hidden />
        <span className="group-open:hidden">Show answers</span>
        <span className="hidden group-open:inline">Hide answers</span>
        <span className="text-xs font-normal text-muted-foreground">— try the questions first</span>
      </summary>
      <ol className="mt-4 space-y-3 text-sm">
        {questions.map((question, index) => (
          <li key={question.promptFr} className="space-y-0.5">
            <p lang="fr" className="text-muted-foreground">
              {index + 1}. {question.promptFr}
            </p>
            <p lang="fr" className="font-medium">
              {LETTERS[question.answerIndex] ?? question.answerIndex + 1}.{" "}
              {question.options[question.answerIndex]}
            </p>
            <p className="text-muted-foreground">{question.explanationEn}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}

/** A model answer for a writing task, closed until the learner opens it. */
export function ModelAnswer({ textFr }: { textFr: string }) {
  return (
    <details className="group rounded-2xl border bg-card p-4" data-testid="model-answer">
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <Eye className="size-4 text-brand" aria-hidden />
        <span className="group-open:hidden">Show a model answer</span>
        <span className="hidden group-open:inline">Hide the model answer</span>
        <span className="text-xs font-normal text-muted-foreground">— write your own first</span>
      </summary>
      <p className="mt-3 text-xs text-muted-foreground">
        One possible answer, written for this app. Yours can be different and still be very good.
      </p>
      <div lang="fr" className="mt-2 space-y-2 leading-relaxed">
        {textFr
          .split(/\n+/)
          .filter((paragraph) => paragraph.trim().length > 0)
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </div>
    </details>
  );
}
