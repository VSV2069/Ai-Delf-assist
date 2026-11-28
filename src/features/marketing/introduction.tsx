import { Brain, GraduationCap, MessagesSquare } from "lucide-react";

import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const PILLARS = [
  {
    icon: MessagesSquare,
    title: "A real conversation, out loud",
    body: "You speak, Camille listens and answers in natural French within a second. No typing, no scripted multiple choice — just the practice that builds speaking confidence.",
  },
  {
    icon: GraduationCap,
    title: "Pitched exactly at your level",
    body: "From slow, simple A1 questions to nuanced C2 debate, vocabulary, grammar and speaking speed adapt to you — and rise as you improve.",
  },
  {
    icon: Brain,
    title: "A teacher who remembers",
    body: "Recurring mistakes, goals and past topics carry over between sessions, so every lesson builds on the last one instead of starting from zero.",
  },
] as const;

export function Introduction() {
  return (
    <section aria-labelledby="intro-title" className="py-24 sm:py-28">
      <div className="container-page space-y-14">
        <Reveal>
          <SectionHeading
            id="intro-title"
            eyebrow="Why it works"
            title="A teacher, not a chatbot."
            description="Most apps teach you to recognise French. DELF AI Examiner trains you to produce it — spontaneously, under time pressure, the way the speaking exam and real life demand."
          />
        </Reveal>
        <ul className="grid gap-5 md:grid-cols-3">
          {PILLARS.map((pillar, index) => (
            <Reveal key={pillar.title} as="li" delay={index * 0.08}>
              <div className="h-full rounded-2xl border bg-card p-7 shadow-soft">
                <div className="flex size-11 items-center justify-center rounded-xl bg-brand-soft">
                  <pillar.icon className="size-5 text-brand" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{pillar.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                  {pillar.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
