import { Check } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import { AUTH_ROUTES, PRICING_PLANS, SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function Pricing() {
  return (
    <section
      id={SECTION_IDS.pricing}
      aria-labelledby="pricing-title"
      className="scroll-mt-20 border-y bg-surface-sunken py-24 sm:py-28"
    >
      <div className="container-page space-y-14">
        <Reveal>
          <SectionHeading
            id="pricing-title"
            eyebrow="Pricing"
            title="Less than one private lesson a month."
            description="Start free. Upgrade when speaking every day becomes a habit."
          />
        </Reveal>

        <ul className="grid gap-5 lg:grid-cols-3">
          {PRICING_PLANS.map((plan, index) => (
            <Reveal key={plan.id} as="li" delay={index * 0.08}>
              <article
                className={cn(
                  "relative flex h-full flex-col rounded-3xl border bg-card p-7 shadow-soft",
                  plan.highlighted && "border-brand/40 shadow-elevated ring-1 ring-brand/20",
                )}
              >
                {plan.highlighted ? (
                  <Badge variant="brand" className="absolute -top-3 left-7">
                    Most popular
                  </Badge>
                ) : null}
                <h3 className="font-display text-2xl font-medium">{plan.name}</h3>
                <p className="mt-2 text-sm text-pretty text-muted-foreground">{plan.description}</p>
                <p className="mt-6 flex items-baseline gap-1.5">
                  <span className="font-display text-5xl font-medium tracking-tight">
                    {plan.price}
                  </span>
                  <span className="text-sm text-muted-foreground">{plan.cadence}</span>
                </p>
                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  size="lg"
                  variant={plan.highlighted ? "default" : "outline"}
                  className="mt-8 w-full"
                >
                  <Link href={`${AUTH_ROUTES.signUp}?plan=${plan.id}`}>{plan.cta}</Link>
                </Button>
              </article>
            </Reveal>
          ))}
        </ul>

        <p className="mx-auto max-w-xl text-center text-sm text-pretty text-muted-foreground">
          Paid plans are not on sale yet. During early access every account is free, no card
          required — we’ll tell you before anything changes.
        </p>
      </div>
    </section>
  );
}
