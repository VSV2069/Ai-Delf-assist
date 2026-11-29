"use client";

import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { startExamAction } from "./actions";

export function StartExamButton({ code, available }: { code: string; available: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="space-y-2">
      <Button
        variant="brand"
        size="lg"
        disabled={!available}
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await startExamAction(code);
            if (result.ok) router.push(`/exam/${result.data.sessionId}`);
            else setError(result.message);
          })
        }
      >
        <Play /> Start the simulation
      </Button>
      {!available ? (
        <p className="text-sm text-muted-foreground">
          The AI examiner is not configured on this deployment yet.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
