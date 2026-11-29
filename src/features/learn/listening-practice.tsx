"use client";

import { useState } from "react";

import type { ComprehensionQuestion } from "@/domain/materials";

import { ComprehensionQuiz } from "./comprehension-quiz";

/** Questions first; the transcript appears once the answers have been checked. */
export function ListeningPractice({
  questions,
  scriptFr,
}: {
  questions: readonly ComprehensionQuestion[];
  scriptFr: string;
}) {
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="space-y-6">
      <ComprehensionQuiz questions={questions} onChecked={() => setRevealed(true)} />
      {revealed ? (
        <section
          aria-labelledby="transcript-title"
          className="space-y-2 rounded-xl border bg-card p-4"
        >
          <h3 id="transcript-title" className="text-sm font-semibold">
            Transcript
          </h3>
          <p className="text-sm leading-relaxed" lang="fr">
            {scriptFr}
          </p>
        </section>
      ) : (
        <p className="text-xs text-muted-foreground">
          The transcript appears after you check your answers.
        </p>
      )}
    </div>
  );
}
