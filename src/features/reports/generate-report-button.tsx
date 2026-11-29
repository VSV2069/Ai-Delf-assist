"use client";

import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";

import { requestReport } from "./request-report";

/** Shown when a completed session has no report yet (e.g. generation failed earlier). */
export function GenerateReportButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      <Button
        variant="brand"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await requestReport(sessionId);
            if (result.ok) router.refresh();
            else setError(result.message);
          })
        }
      >
        <Sparkles /> Write my report
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
