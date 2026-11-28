import {
  AudioLines,
  BookOpen,
  Ear,
  Languages,
  MessageCircle,
  PenLine,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

import { TEACHER_MODE_INFO, TEACHER_MODES } from "@/domain/learning";

import { SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

const MODULES = [
  {
    icon: MessageCircle,
    title: "Speaking",
    body: "Topic-based conversations at your level, from ordering at a café to debating remote work.",
    primary: true,
  },
  {
    icon: Languages,
    title: "Grammar",
    body: "Short explanations and exercises built around the mistakes you actually make.",
  },
  {
    icon: BookOpen,
    title: "Vocabulary",
    body: "Flashcards with spaced repetition, filled with words from your own conversations.",
  },
  {
    icon: AudioLines,
    title: "Pronunciation",
    body: "Targeted practice on the sounds that trip you up — nasal vowels, the French “r”, liaisons.",
  },
  {
    icon: Ear,
    title: "Listening",
    body: "Natural-speed audio with comprehension questions, from announcements to interviews.",
  },
  {
    icon: ScrollText,
    title: "Reading",
    body: "Graded French texts with questions that check you understood, not just translated.",
  },
  {
    icon: PenLine,
    title: "Writing",
    body: "Emails, opinions and essays with detailed AI feedback on structure and accuracy.",
  },
] as const;

export function Features() {
  return (
    <section
      id={SECTION_IDS.features}
      aria-labelledby="features-title"
      className="scroll-mt-20 border-y bg-surface-sunken py-24 sm:py-28"
    >
      <div className="container-page space-y-14">
        <Reveal>
          <SectionHeading
            id="features-title"
            eyebrow="Learn French"
            title="Speaking first. Everything else in support."
            description="Conversation is the heart of every lesson. The Learning Center fills the gaps your conversations reveal."
          />
        </Reveal>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((module, index) => (
            <Reveal
              key={module.title}
              as="li"
              delay={(index % 4) * 0.06}
              className={"primary" in module ? "sm:col-span-2" : undefined}
            >
              <div
                className={
                  "primary" in module
                    ? "flex h-full flex-col justify-between gap-8 rounded-2xl bg-primary p-7 text-primary-foreground shadow-elevated"
                    : "h-full rounded-2xl border bg-card p-6 shadow-soft"
                }
              >
                <module.icon
                  className={"primary" in module ? "size-7 text-brand-soft" : "size-5 text-brand"}
                  aria-hidden="true"
                />
                <div>
                  <h3
                    className={
                      "primary" in module
                        ? "font-display text-display-md"
                        : "mt-4 font-semibold tracking-tight"
                    }
                  >
                    {module.title}
                  </h3>
                  <p
                    className={
                      "primary" in module
                        ? "mt-3 max-w-sm text-pretty text-primary-foreground/75"
                        : "mt-2 text-sm leading-relaxed text-pretty text-muted-foreground"
                    }
                  >
                    {module.body}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>

        <Reveal>
          <div className="grid gap-6 rounded-3xl border bg-card p-6 shadow-soft sm:p-8 lg:grid-cols-[1fr_2fr] lg:items-center">
            <div className="space-y-2">
              <ShieldCheck className="size-6 text-brand" aria-hidden="true" />
              <h3 className="font-display text-display-md">Three teachers in one.</h3>
              <p className="text-sm text-muted-foreground">
                Switch styles whenever you like — the conversation adapts instantly.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-3">
              {TEACHER_MODES.map((mode) => (
                <li key={mode} className="rounded-2xl bg-surface-sunken p-5">
                  <p className="font-semibold">{TEACHER_MODE_INFO[mode].label}</p>
                  <p className="mt-1.5 text-sm text-pretty text-muted-foreground">
                    {TEACHER_MODE_INFO[mode].summary}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
