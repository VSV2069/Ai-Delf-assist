"use client";

import {
  ArrowRight,
  CheckCircle2,
  MessageSquareQuote,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useId, useState } from "react";

import { wordCount } from "@/ai/evaluation/quotes";
import type { CriterionResult, WritingFeedback } from "@/ai/evaluation/writing-feedback";
import { ruleLabel } from "@/ai/evaluation/learning-feedback";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const RESULT: Record<
  CriterionResult,
  { label: string; variant: "success" | "brand" | "warning" | "outline" }
> = {
  met: { label: "Done", variant: "success" },
  partly: { label: "Partly", variant: "brand" },
  not_met: { label: "Missing", variant: "warning" },
  not_enough: { label: "Not enough to judge", variant: "outline" },
};

async function requestFeedback(slug: string, text: string): Promise<WritingFeedback | string> {
  try {
    const response = await fetch("/api/learn/writing", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ slug, text }),
    });
    const body = (await response.json().catch(() => null)) as {
      feedback?: WritingFeedback;
      error?: { message?: string; details?: { missing?: string[] } };
    } | null;
    if (response.ok && body?.feedback) return body.feedback;
    const missing = body?.error?.details?.missing;
    return missing?.length
      ? `Writing feedback is not configured on this deployment (missing ${missing.join(", ")}).`
      : (body?.error?.message ?? "Your feedback could not be generated. Please try again.");
  } catch {
    return "Check your internet connection and try again.";
  }
}

/** Write, then get practice feedback. The text is analysed once and never stored. */
export function WritingEditor({
  slug,
  minWords,
  maxWords,
}: {
  slug: string;
  minWords: number;
  maxWords: number;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<WritingFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const words = wordCount(text);

  const submit = async () => {
    setPending(true);
    setError(null);
    const result = await requestFeedback(slug, text);
    setPending(false);
    if (typeof result === "string") setError(result);
    else setFeedback(result);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor={`${id}-text`}>Your text</Label>
        <Textarea
          id={`${id}-text`}
          lang="fr"
          rows={10}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby={`${id}-count`}
        />
        <p id={`${id}-count`} className="tabular text-xs text-muted-foreground">
          {words} {words === 1 ? "word" : "words"} · aim for {minWords}–{maxWords}. Your text is
          sent once for feedback and is not saved.
        </p>
      </div>
      {error ? (
        <Alert variant="warning">
          <TriangleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <Button variant="brand" onClick={submit} loading={pending} disabled={!text.trim()}>
        <Sparkles /> {pending ? "Reading your text…" : "Get feedback"}
      </Button>

      {feedback ? (
        <section
          aria-labelledby={`${id}-feedback`}
          className="space-y-5 rounded-2xl border bg-card p-5"
        >
          <h2 id={`${id}-feedback`} className="text-sm font-semibold">
            Feedback on your text
          </h2>
          <p>{feedback.summary}</p>
          {feedback.lengthNote ? (
            <p className="text-sm text-muted-foreground">{feedback.lengthNote}</p>
          ) : null}
          <ul className="space-y-3" aria-label="The task’s criteria">
            {feedback.criteria.map((item) => (
              <li key={item.criterion} className="space-y-1 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <Badge variant={RESULT[item.result].variant}>{RESULT[item.result].label}</Badge>
                  <span className="font-medium">{item.criterion}</span>
                </p>
                {item.comment ? <p className="text-muted-foreground">{item.comment}</p> : null}
                {item.evidence.map((quote) => (
                  <p
                    key={quote}
                    className="flex gap-2 border-l-2 border-brand/40 pl-3 text-muted-foreground"
                  >
                    <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <q lang="fr">{quote}</q>
                  </p>
                ))}
              </li>
            ))}
          </ul>
          {feedback.corrections.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Corrections</h3>
              <ul className="divide-y rounded-xl border">
                {feedback.corrections.map((item) => (
                  <li key={item.original} className="space-y-1 px-3 py-2.5 text-sm">
                    <p className="flex flex-wrap items-center gap-1.5" lang="fr">
                      <span className="text-muted-foreground line-through decoration-destructive/60">
                        {item.original}
                      </span>
                      <ArrowRight className="size-3.5 text-muted-foreground" aria-label="becomes" />
                      <span className="font-medium">{item.corrected}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.explanation} · {ruleLabel(item.ruleKey)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 text-sm">
              <h3 className="flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="size-4 text-success" aria-hidden /> What works
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                {feedback.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5 text-sm">
              <h3 className="font-semibold">To improve</h3>
              <ul className="list-disc space-y-1 pl-5">
                {feedback.improvements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Practice feedback generated by AI — not a grade and not an official DELF or DALF result.
          </p>
        </section>
      ) : null}
    </div>
  );
}
