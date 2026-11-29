"use client";

import { CheckCircle2, XCircle } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/** One multiple-choice question as a native radio group; feedback after checking. */
export function ChoiceQuestion({
  name,
  index,
  prompt,
  options,
  answerIndex,
  explanation,
  value,
  checked,
  onChange,
}: {
  name: string;
  index: number;
  prompt: string;
  options: readonly string[];
  answerIndex: number;
  explanation: string;
  value: number | null;
  checked: boolean;
  onChange: (value: number) => void;
}) {
  const correct = value === answerIndex;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium" lang="fr">
        {index + 1}. {prompt}
      </legend>
      <div className="grid gap-2">
        {options.map((option, optionIndex) => (
          <label
            key={option}
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring",
              checked && optionIndex === answerIndex && "border-success/60 bg-success-soft/40",
              checked && value === optionIndex && !correct && "border-destructive/60",
            )}
          >
            <input
              type="radio"
              name={name}
              className="mt-0.5 accent-[var(--brand)]"
              checked={value === optionIndex}
              disabled={checked}
              onChange={() => onChange(optionIndex)}
            />
            <span lang="fr">{option}</span>
          </label>
        ))}
      </div>
      {checked ? (
        <p className="flex items-start gap-1.5 text-sm" role="status">
          {correct ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          ) : (
            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          )}
          <span>
            <span className="font-medium">{correct ? "Correct." : "Not quite."}</span>{" "}
            <span className="text-muted-foreground">{explanation}</span>
          </span>
        </p>
      ) : null}
    </fieldset>
  );
}
