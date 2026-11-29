import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Info,
  Lightbulb,
  MessageSquareQuote,
  Mic,
  ScanFace,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { visionObservations } from "@/ai/analysis/vision";
import {
  FEEDBACK_DIMENSIONS,
  ruleLabel,
  type Band,
  type FeedbackDimension,
} from "@/ai/evaluation/learning-feedback";
import type { SpeechMetricsInput } from "@/domain/analytics";
import { REPORT_DISCLAIMER } from "@/domain/reports";
import { formatShortDuration } from "@/lib/utils/format";
import type { ReportView as Report } from "@/server/reports";

const DIMENSION_LABELS: Record<FeedbackDimension, { label: string; hint: string }> = {
  fluency: { label: "Fluency", hint: "How easily you kept talking" },
  grammar: { label: "Grammar", hint: "Accuracy of forms and tenses" },
  vocabulary: { label: "Vocabulary", hint: "Range and precision of words" },
  coherence: { label: "Coherence", hint: "Linking ideas clearly" },
  interaction: { label: "Interaction", hint: "Answering and keeping the exchange going" },
};

const BAND_LABELS: Record<
  Band,
  { label: string; variant: "success" | "brand" | "warning" | "secondary" }
> = {
  above_level: { label: "Above your level", variant: "success" },
  at_level: { label: "At your level", variant: "brand" },
  below_level: { label: "Keep working on it", variant: "warning" },
  insufficient_evidence: { label: "Not enough to judge", variant: "secondary" },
};

function seconds(ms: number | null): string {
  return ms === null ? "—" : `${(ms / 1000).toFixed(1)} s`;
}

export function ReportView({
  report,
  analytics,
  level,
}: {
  report: Report;
  analytics: SpeechMetricsInput | null;
  level: string;
}) {
  const { metrics } = report;
  return (
    <div className="space-y-6">
      <Card className="border-brand/30 bg-brand-soft/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand" aria-hidden /> Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="leading-relaxed">{report.summary}</p>
          {!metrics.evidenceStored ? (
            <p className="text-xs text-muted-foreground">
              Transcripts are off, so this report doesn’t quote what you said.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <section aria-labelledby="skills-title" className="space-y-3">
        <h2 id="skills-title" className="text-sm font-semibold">
          Skills compared with {level}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          {FEEDBACK_DIMENSIONS.map((key) => {
            const dimension = metrics.dimensions[key];
            const band = BAND_LABELS[dimension.band];
            return (
              <Card key={key}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>{DIMENSION_LABELS[key].label}</CardTitle>
                    <Badge variant={band.variant}>{band.label}</Badge>
                  </div>
                  <CardDescription>{DIMENSION_LABELS[key].hint}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {dimension.comment ? <p>{dimension.comment}</p> : null}
                  {dimension.evidence.length > 0 ? (
                    <ul className="space-y-1.5" aria-label="What you said">
                      {dimension.evidence.map((quote) => (
                        <li
                          key={quote}
                          className="flex gap-2 border-l-2 border-brand/40 pl-3 text-muted-foreground"
                        >
                          <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                          <q lang="fr">{quote}</q>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Pronunciation</CardTitle>
                <Badge variant="outline">Not assessed</Badge>
              </div>
              <CardDescription>
                A text transcript can’t judge pronunciation, so we don’t pretend to. During a
                lesson, ask “How is my pronunciation?” in the Assistant tab for the teacher’s
                impression.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-success" aria-hidden /> What went well
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.strengths.length > 0 ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                {report.strengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Speak a little longer next time.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="size-4 text-brand" aria-hidden /> To improve
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.improvements.length > 0 ? (
              <ul className="list-disc space-y-1.5 pl-5 text-sm">
                {report.improvements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing specific this time.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="size-4 text-brand" aria-hidden /> Corrections
          </CardTitle>
          <CardDescription>
            Only mistakes in words we heard clearly. Anything the speech recognition was unsure
            about is never counted as a mistake.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.corrections.length === 0 ? (
            <p className="text-sm text-muted-foreground">No corrections to show.</p>
          ) : (
            <ul className="divide-y">
              {metrics.corrections.map((correction) => (
                <li key={correction.original} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm" lang="fr">
                    <span className="text-muted-foreground line-through decoration-destructive/60">
                      {correction.original}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-label="becomes" />
                    <span className="font-medium">{correction.corrected}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">{correction.explanation}</p>
                  <Badge variant="outline">{ruleLabel(correction.ruleKey)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="size-4 text-brand" aria-hidden /> Useful vocabulary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {metrics.vocabulary.length === 0 ? (
              <p className="text-sm text-muted-foreground">No new words suggested this time.</p>
            ) : (
              <dl className="space-y-3 text-sm">
                {metrics.vocabulary.map((item) => (
                  <div key={item.word}>
                    <dt className="font-medium" lang="fr">
                      {item.word}
                    </dt>
                    <dd className="text-muted-foreground">{item.meaning}</dd>
                    <dd className="text-muted-foreground italic" lang="fr">
                      {item.example}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="size-4 text-brand" aria-hidden /> Your speaking
            </CardTitle>
            <CardDescription>Measured in the classroom; no audio was recorded.</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics ? (
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">You spoke</dt>
                  <dd className="tabular font-semibold">
                    {formatShortDuration(analytics.studentSpeakingMs / 1000)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Words</dt>
                  <dd className="tabular font-semibold">{analytics.wordsSpoken}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Words per minute</dt>
                  <dd className="tabular font-semibold">{analytics.wordsPerMinute ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Long pauses (&gt; 3 s)</dt>
                  <dd className="tabular font-semibold">{analytics.longPauseCount}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden /> Time to answer
                  </dt>
                  <dd className="tabular font-semibold">
                    {seconds(analytics.avgResponseLatencyMs)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Encouragements</dt>
                  <dd className="tabular font-semibold">{analytics.nudgesGiven}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                No speaking statistics for this session.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {analytics?.visionObservations ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScanFace className="size-4 text-brand" aria-hidden /> Camera observations
            </CardTitle>
            <CardDescription>
              Measured on your device during about{" "}
              {formatShortDuration(analytics.visionObservations.measuredSeconds)} — framing and
              posture only, never feelings or personality, and never used for any score.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">
              {visionObservations(analytics.visionObservations).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {report.recommendedNext ? (
        <Card>
          <CardHeader>
            <CardTitle>Next step</CardTitle>
            <CardDescription>{report.recommendedNext.reason}</CardDescription>
          </CardHeader>
          {report.recommendedNext.ruleKey ? (
            <CardContent>
              <Badge variant="brand">{ruleLabel(report.recommendedNext.ruleKey)}</Badge>
            </CardContent>
          ) : null}
        </Card>
      ) : null}

      <Alert>
        <Info aria-hidden />
        <AlertDescription>{REPORT_DISCLAIMER}</AlertDescription>
      </Alert>
    </div>
  );
}
