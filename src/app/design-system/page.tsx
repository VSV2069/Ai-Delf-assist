import { ArrowRight, BookOpenCheck, Info, Mic, Sparkles, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type * as React from "react";

import { Logo } from "@/components/brand/logo";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { CEFR_LEVELS } from "@/domain/cefr";
import { InteractiveDemos } from "@/features/design-system/interactive-demos";
import { getServerEnv } from "@/lib/env/server";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const COLOR_TOKENS = [
  ["background", "bg-background"],
  ["card", "bg-card"],
  ["surface-sunken", "bg-surface-sunken"],
  ["primary", "bg-primary"],
  ["brand", "bg-brand"],
  ["brand-soft", "bg-brand-soft"],
  ["muted", "bg-muted"],
  ["success", "bg-success"],
  ["warning", "bg-warning"],
  ["destructive", "bg-destructive"],
  ["info", "bg-info"],
  ["border", "bg-border"],
] as const;

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <h2 className="font-display text-display-md">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

function ColorSwatches() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {COLOR_TOKENS.map(([name, className]) => (
        <div key={name} className="overflow-hidden rounded-xl border bg-card">
          <div className={`h-14 ${className}`} />
          <p className="px-3 py-2 font-mono text-xs text-muted-foreground">{name}</p>
        </div>
      ))}
    </div>
  );
}

function Showcase() {
  return (
    <div className="space-y-16">
      <Section title="Color" description="Semantic OKLCH tokens. Components never use raw hex.">
        <ColorSwatches />
      </Section>

      <Section
        title="Typography"
        description="Fraunces for display moments, Geist for interface text, Geist Mono for timers."
      >
        <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <p className="font-display text-display-xl text-balance">
            Meet your personal AI French teacher.
          </p>
          <p className="font-display text-display-md italic">« Pouvez-vous développer ? »</p>
          <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
            Practice French naturally, improve your speaking skills and prepare for DELF and DALF
            examinations with an intelligent virtual teacher.
          </p>
          <p className="text-sm">Body small — transcript, captions and helper text.</p>
          <p className="tabular font-mono text-2xl">04:59</p>
        </div>
      </Section>

      <Section title="Buttons" description="Primary navy, brand violet for key moments only.">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Start learning</Button>
          <Button variant="brand">
            <Sparkles /> Start exam simulation
          </Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">End session</Button>
          <Button variant="link">Learn more</Button>
          <Button size="icon-lg" variant="outline" aria-label="Microphone">
            <Mic />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button>Default</Button>
          <Button size="lg">Large</Button>
          <Button size="xl">
            Extra large <ArrowRight />
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <InteractiveDemos />
      </Section>

      <Section title="Badges" description="Levels, statuses and labels.">
        <div className="flex flex-wrap gap-2">
          {CEFR_LEVELS.map((level) => (
            <Badge key={level} variant="brand">
              {level}
            </Badge>
          ))}
          <Badge variant="success">Completed</Badge>
          <Badge variant="warning">Needs practice</Badge>
          <Badge variant="destructive">Connection lost</Badge>
          <Badge variant="info">Live</Badge>
          <Badge variant="outline">Demo data</Badge>
          <Badge variant="secondary">Fallback avatar</Badge>
        </div>
      </Section>

      <Section title="Cards & forms" description="Surfaces for content and input.">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Recommended next lesson</CardTitle>
              <CardDescription>Le passé composé avec être — 12 minutes</CardDescription>
              <CardAction>
                <Badge variant="brand">B1</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Weekly goal</span>
                <span className="tabular font-medium">72 / 120 min</span>
              </div>
              <Progress value={60} aria-label="Weekly goal progress" />
            </CardContent>
            <CardFooter className="border-t">
              <Button className="w-full sm:w-auto">
                Start lesson <ArrowRight />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Form elements</CardTitle>
              <CardDescription>Labels, inputs and validation states.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ds-email">Email</Label>
                <Input id="ds-email" type="email" placeholder="marie@example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-invalid">Password</Label>
                <Input id="ds-invalid" type="password" aria-invalid defaultValue="123" />
                <p className="text-xs text-destructive">Use at least 8 characters.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ds-text">Writing exercise</Label>
                <Textarea id="ds-text" placeholder="Décrivez votre dernier voyage…" />
              </div>
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section title="Alerts" description="Inline, contextual messages.">
        <div className="grid gap-3">
          <Alert variant="info">
            <Info />
            <AlertTitle>Camera analysis stays on your device</AlertTitle>
            <AlertDescription>
              Video frames are never uploaded. You can turn it off any time.
            </AlertDescription>
          </Alert>
          <Alert variant="warning">
            <TriangleAlert />
            <AlertTitle>Fallback teacher</AlertTitle>
            <AlertDescription>
              No avatar provider is configured, so an illustrated teacher is shown.
            </AlertDescription>
          </Alert>
        </div>
      </Section>

      <Section title="States" description="Empty, error and loading — every view needs all three.">
        <div className="grid gap-6 lg:grid-cols-3">
          <EmptyState
            icon={BookOpenCheck}
            title="No sessions yet"
            description="Your first conversation with your teacher will appear here."
            action={<Button size="sm">Start a lesson</Button>}
          />
          <ErrorState
            action={
              <Button size="sm" variant="outline">
                Try again
              </Button>
            }
          />
          <div className="rounded-2xl border bg-card p-6">
            <LoadingState label="Connecting to your teacher…" />
            <Separator className="my-4" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        </div>
      </Section>

      <Section title="Dark surface" description="Used by the classroom stage.">
        <div className="dark rounded-3xl bg-background p-6 text-foreground sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="info">Live</Badge>
            <Badge variant="brand">B1 · Friendly teacher</Badge>
            <Button variant="secondary" size="icon-lg" aria-label="Microphone">
              <Mic />
            </Button>
            <Button variant="destructive">End session</Button>
          </div>
          <p className="mt-6 max-w-xl text-sm text-muted-foreground">
            « Très bien ! Et qu’avez-vous fait le week-end dernier ? »
          </p>
        </div>
      </Section>
    </div>
  );
}

export default function DesignSystemPage() {
  // Internal tool: available in development and preview builds only.
  if (process.env.NODE_ENV === "production" && getServerEnv().ENABLE_INTERNAL_TOOLS !== "true") {
    notFound();
  }

  return (
    <main className="container-page space-y-12 py-10 sm:py-14">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="rounded-md">
          <Logo />
        </Link>
        <Badge variant="outline">Internal · Design system</Badge>
      </header>
      <Showcase />
    </main>
  );
}
