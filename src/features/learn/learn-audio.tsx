"use client";

import { Headphones, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; url: string }
  | { status: "error"; message: string };

/** One synthesis per material per page visit (each costs a provider call). */
const cache = new Map<string, Promise<Blob | string>>();

async function fetchAudio(kind: string, slug: string): Promise<Blob | string> {
  try {
    const response = await fetch("/api/learn/audio", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, slug }),
    });
    if (response.ok) return await response.blob();
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string; details?: { missing?: string[] } };
    } | null;
    const missing = body?.error?.details?.missing;
    return missing?.length
      ? `Recordings are not configured on this deployment (missing ${missing.join(", ")}).`
      : (body?.error?.message ?? "The recording could not be prepared. Please try again.");
  } catch {
    return "Check your internet connection and try again.";
  }
}

/**
 * AI-voiced recording of an original practice script, fetched only when the
 * learner asks for it; native controls (play, pause, replay).
 */
export function LearnAudio({
  kind,
  slug,
  label,
}: {
  kind: "listening" | "pronunciation";
  slug: string;
  label: string;
}) {
  const [state, setState] = useState<State>({ status: "idle" });

  useEffect(
    () => () => {
      if (state.status === "ready") URL.revokeObjectURL(state.url);
    },
    [state],
  );

  const load = async () => {
    setState({ status: "loading" });
    const key = `${kind}/${slug}`;
    let pending = cache.get(key);
    if (!pending) {
      pending = fetchAudio(kind, slug);
      cache.set(key, pending);
    }
    const result = await pending;
    if (typeof result === "string") {
      cache.delete(key);
      setState({ status: "error", message: result });
    } else {
      setState({ status: "ready", url: URL.createObjectURL(result) });
    }
  };

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Headphones className="size-4 text-brand" aria-hidden />
        <span className="text-sm font-medium">{label}</span>
        <Badge variant="outline">AI voice · original practice script</Badge>
      </div>
      {state.status === "ready" ? (
        <audio controls src={state.url} className="w-full" aria-label={label} />
      ) : state.status === "error" ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{state.message}</span>
            <Button size="sm" variant="outline" onClick={load}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <Button variant="outline" onClick={load} loading={state.status === "loading"}>
          {state.status === "loading" ? "Preparing the recording…" : "Load the recording"}
        </Button>
      )}
    </div>
  );
}
