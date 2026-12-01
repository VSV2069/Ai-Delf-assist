import { ArrowLeft, ArrowRight, Clock, Lightbulb } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { learnArea, type LearnArea } from "@/domain/learn";
import { PRONUNCIATION_FOCUS_LABELS } from "@/domain/pronunciation";
import { StartSessionButton } from "@/features/classroom/start-session-button";
import { AnswerKey, ModelAnswer } from "@/features/learn/answer-key";
import { ComprehensionQuiz } from "@/features/learn/comprehension-quiz";
import { GrammarExercises } from "@/features/learn/grammar-exercises";
import { LearnAudio } from "@/features/learn/learn-audio";
import { ListeningPractice } from "@/features/learn/listening-practice";
import { VoiceRecorder } from "@/features/learn/voice-recorder";
import { WritingEditor } from "@/features/learn/writing-editor";
import { isAiConfigured } from "@/lib/env/server";
import { frenchTypography } from "@/lib/utils/format";
import { requireOnboardedLearner } from "@/server/learner";
import { getMaterial, type MaterialDetail } from "@/server/learn";

export const metadata: Metadata = { title: "Learning Center" };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">{children}</CardContent>
    </Card>
  );
}

function Glossary({ items }: { items: readonly { fr: string; en: string }[] }) {
  if (items.length === 0) return null;
  return (
    <Section title="Glossary">
      <dl className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.fr}>
            <dt className="font-medium" lang="fr">
              {item.fr}
            </dt>
            <dd className="text-muted-foreground">{item.en}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}

function PhraseList({ items }: { items: readonly { fr: string; en: string }[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.fr}>
          <span className="font-medium" lang="fr">
            {item.fr}
          </span>
          <span className="block text-muted-foreground">{item.en}</span>
        </li>
      ))}
    </ul>
  );
}

function MaterialBody({ material }: { material: MaterialDetail }) {
  const classroom = isAiConfigured();
  const { content } = material;
  switch (content.type) {
    case "speaking_topic":
      return (
        <div className="space-y-6">
          <Section title="What you’ll talk about">
            <p>{content.briefEn}</p>
            <ul className="list-disc space-y-1 pl-5">
              {content.objectivesEn.map((objective) => (
                <li key={objective}>{objective}</li>
              ))}
            </ul>
            <StartSessionButton
              input={{ kind: "lesson", materialId: material.id }}
              label="Start the conversation"
              available={classroom}
              variant="brand"
            />
          </Section>
          <Section title="Useful expressions">
            <PhraseList items={content.usefulExpressions} />
          </Section>
        </div>
      );
    case "grammar_lesson":
      return (
        <div className="space-y-6">
          <Section title="The rule">
            <p className="leading-relaxed">{content.explanationEn}</p>
            <PhraseList items={content.examples} />
          </Section>
          <Section title="Common mistakes">
            <ul className="space-y-2">
              {content.commonMistakes.map((item) => (
                <li key={item.wrong}>
                  <p className="flex flex-wrap items-center gap-1.5" lang="fr">
                    <span className="text-muted-foreground line-through decoration-destructive/60">
                      {item.wrong}
                    </span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-label="becomes" />
                    <span className="font-medium">{item.right}</span>
                  </p>
                  <p className="text-muted-foreground">{item.whyEn}</p>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Exercises">
            <GrammarExercises exercises={content.exercises} />
          </Section>
          <Section title="Practise it in conversation">
            <p className="text-muted-foreground">
              A short guided conversation with your AI teacher on this point.
            </p>
            <StartSessionButton
              input={{ kind: "lesson", materialId: material.id }}
              label="Start guided practice"
              available={classroom}
            />
          </Section>
        </div>
      );
    case "listening":
      return (
        <div className="space-y-6">
          <Section title="Listen">
            <p>{content.contextEn}</p>
            <LearnAudio kind="listening" slug={material.slug} label="Recording" />
          </Section>
          <Section title="Questions">
            <ListeningPractice questions={content.questions} scriptFr={content.scriptFr} />
          </Section>
          <Glossary items={content.glossary} />
          <AnswerKey questions={content.questions} />
        </div>
      );
    case "reading":
      return (
        <div className="space-y-6">
          <Section title={content.textTitleFr}>
            <div className="space-y-3 leading-relaxed" lang="fr">
              {content.textFr.split("\n\n").map((paragraph, index) => (
                <p key={index} className="whitespace-pre-line">
                  {paragraph}
                </p>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{content.sourceLabel}.</p>
          </Section>
          <Section title="Questions">
            <ComprehensionQuiz questions={content.questions} />
          </Section>
          <Glossary items={content.glossary} />
          <AnswerKey questions={content.questions} />
        </div>
      );
    case "writing":
      return (
        <div className="space-y-6">
          <Section title="Your task">
            <p className="font-medium" lang="fr">
              {content.taskFr}
            </p>
            <p className="text-muted-foreground">{content.taskEn}</p>
            <p className="text-muted-foreground">
              {content.minWords}–{content.maxWords} words. The feedback looks at:
            </p>
            <ul className="list-disc space-y-1 pl-5">
              {content.criteriaEn.map((criterion) => (
                <li key={criterion}>{criterion}</li>
              ))}
            </ul>
          </Section>
          <Section title="Useful phrases">
            <PhraseList items={content.usefulPhrases} />
          </Section>
          <Section title="Write">
            <WritingEditor
              slug={material.slug}
              minWords={content.minWords}
              maxWords={content.maxWords}
            />
          </Section>
          {content.modelAnswerFr ? <ModelAnswer textFr={content.modelAnswerFr} /> : null}
        </div>
      );
    case "pronunciation":
      return (
        <div className="space-y-6">
          <Section title={PRONUNCIATION_FOCUS_LABELS[content.focus]}>
            <p className="leading-relaxed">{content.explanationEn}</p>
            <ul className="space-y-1.5">
              {content.tipsEn.map((tip) => (
                <li key={tip} className="flex gap-2">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> {tip}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Listen, then repeat">
            <ul className="grid gap-2 sm:grid-cols-2" aria-label="Minimal pairs">
              {content.minimalPairs.map((pair) => (
                <li key={`${pair.a}-${pair.b}`} className="rounded-lg border px-3 py-2">
                  <span className="font-medium" lang="fr">
                    {pair.a}
                  </span>{" "}
                  <span className="text-muted-foreground">/</span>{" "}
                  <span className="font-medium" lang="fr">
                    {pair.b}
                  </span>
                  {pair.noteEn ? (
                    <span className="block text-xs text-muted-foreground">{pair.noteEn}</span>
                  ) : null}
                </li>
              ))}
            </ul>
            <ul className="space-y-1" lang="fr">
              {content.practiceSentencesFr.map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
            <LearnAudio kind="pronunciation" slug={material.slug} label="Model pronunciation" />
            <VoiceRecorder />
            <p className="text-xs text-muted-foreground">
              Compare your recording with the model. For the teacher’s impression of your
              pronunciation, ask “How is my pronunciation?” during a lesson.
            </p>
          </Section>
        </div>
      );
  }
}

async function MaterialContent({ area, slug }: { area: LearnArea; slug: string }) {
  await requireOnboardedLearner(`/learn/${area.key}/${slug}`);
  let material: MaterialDetail | null;
  try {
    material = await getMaterial(area.kind, slug);
  } catch {
    return (
      <ErrorState description="We couldn’t load this activity right now. Please refresh in a moment." />
    );
  }
  if (!material) notFound();
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="brand">{material.level}</Badge>
          <span>{area.title}</span>
          {material.estimatedMinutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden /> {material.estimatedMinutes} min
            </span>
          ) : null}
        </div>
        <h1 className="font-display text-display-lg" lang="fr">
          {frenchTypography(material.title)}
        </h1>
        <p className="text-muted-foreground">{material.summary}</p>
      </header>
      <MaterialBody material={material} />
    </div>
  );
}

async function MaterialView({ params }: { params: Promise<{ area: string; slug: string }> }) {
  const { area: key, slug } = await params;
  const area = learnArea(key);
  if (!area) notFound();
  return (
    <>
      <Link
        href={`/learn/${area.key}`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden /> {area.title}
      </Link>
      <MaterialContent area={area} slug={slug} />
    </>
  );
}

export default function MaterialPage({ params }: PageProps<"/learn/[area]/[slug]">) {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
          <MaterialView params={params} />
        </Suspense>
      </div>
    </div>
  );
}
