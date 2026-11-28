"use client";

import { Check } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import type * as React from "react";

import { cn } from "@/lib/utils/cn";

export interface RadioCardOption<T extends string> {
  value: T;
  title: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
  disabled?: boolean;
}

interface RadioCardsProps<T extends string> {
  value: T | undefined;
  onValueChange: (value: T) => void;
  options: readonly RadioCardOption<T>[];
  /** Accessible name of the group (usually the step question). */
  label: string;
  columns?: 1 | 2 | 3;
  className?: string;
  name?: string;
  "aria-describedby"?: string;
}

/** Large, fully clickable radio options (keyboard: arrow keys). */
export function RadioCards<T extends string>({
  value,
  onValueChange,
  options,
  label,
  columns = 2,
  className,
  name,
  ...aria
}: RadioCardsProps<T>) {
  return (
    <RadioGroupPrimitive.Root
      value={value ?? ""}
      onValueChange={(next) => onValueChange(next as T)}
      aria-label={label}
      name={name}
      className={cn(
        "grid gap-3",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-3",
        className,
      )}
      {...aria}
    >
      {options.map((option) => (
        <RadioGroupPrimitive.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="group relative flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 text-left shadow-xs transition-[border-color,box-shadow,background-color] outline-none hover:border-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-brand data-[state=checked]:bg-brand-soft/40 data-[state=checked]:ring-1 data-[state=checked]:ring-brand"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-input bg-card transition-colors group-data-[state=checked]:border-brand group-data-[state=checked]:bg-brand"
          >
            <RadioGroupPrimitive.Indicator>
              <Check className="size-3 text-brand-foreground" strokeWidth={3} />
            </RadioGroupPrimitive.Indicator>
          </span>
          <span className="min-w-0 flex-1 space-y-1">
            <span className="flex items-center justify-between gap-2">
              <span className="font-medium">{option.title}</span>
              {option.aside}
            </span>
            {option.description ? (
              <span className="block text-sm text-pretty text-muted-foreground">
                {option.description}
              </span>
            ) : null}
          </span>
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
