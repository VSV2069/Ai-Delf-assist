"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { CreateSessionInput } from "@/domain/sessions";

import { startSessionAction } from "./actions";

interface StartSessionButtonProps {
  input: CreateSessionInput;
  label: string;
  /** False when the AI teacher is not configured: the button explains why. */
  available: boolean;
  variant?: "default" | "outline" | "brand";
  className?: string;
}

export function StartSessionButton({
  input,
  label,
  available,
  variant = "default",
  className,
}: StartSessionButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const start = () => {
    setError(null);
    startTransition(async () => {
      const result = await startSessionAction(input);
      if (result.ok) router.push(`/classroom/${result.data.sessionId}`);
      else setError(result.message);
    });
  };

  return (
    <div className="space-y-1.5">
      <Button
        onClick={start}
        loading={pending}
        disabled={!available}
        variant={variant}
        className={className}
      >
        {label} <ArrowRight />
      </Button>
      {!available ? (
        <p className="text-xs text-muted-foreground">
          The AI classroom is not configured on this deployment yet.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
