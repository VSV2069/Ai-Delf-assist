import { ClipboardList, FileBarChart2, Mic, Video } from "lucide-react";

import { SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const STEPS = [
  {
    icon: ClipboardList,
    title: "Set your level and goal",
    body: "Tell us where you are, where you want to be and what you find hardest. A short placement conversation is optional.",
  },
  {
    icon: Video,
    title: "Enter the classroom",
    body: "Allow your microphone — the camera is optional. Choose a friendly teacher, a strict one or an official examiner.",
  },
  {
    icon: Mic,
    title: "Speak naturally",
    body: "Answer, hesitate, start again. Your teacher waits through natural pauses and encourages you when you get stuck.",
  },
  {
    icon: FileBarChart2,
    title: "Get your report",
    body: "Fluency, grammar, vocabulary and coherence — each point backed by quotes from what you said, plus what to practise next.",
  },
] as const;

export function HowItWorks() {
  return (
    <section
      id={SECTION_IDS.howItWorks}
      aria-labelledby="how-title"
      className="scroll-mt-20 border-y bg-surface-sunken py-24 sm:py-28"
    >
      <div className="container-page space-y-14">
        <Reveal>
          <SectionHeading
            id="how-title"
            eyebrow="How it works"
            title="From first word to exam-ready, in four steps."
          />
        </Reveal>
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <Reveal key={step.title} as="li" delay={index * 0.08}>
              <div className="relative h-full rounded-2xl border bg-card p-6 shadow-soft">
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <step.icon className="size-[1.125rem]" aria-hidden="true" />
                  </div>
                  <span
                    className="font-display text-3xl text-muted-foreground/40"
                    aria-hidden="true"
                  >
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-5 font-semibold tracking-tight">
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
                  {step.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
