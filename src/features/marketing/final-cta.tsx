import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import { AUTH_ROUTES } from "./content";
import { Reveal } from "./reveal";

export function FinalCta() {
  return (
    <section aria-labelledby="final-cta-title" className="pb-24 sm:pb-28">
      <div className="container-page">
        <Reveal>
          <div className="dark relative overflow-hidden rounded-3xl bg-background px-6 py-16 text-center text-foreground shadow-floating sm:px-12 sm:py-20">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_0%,oklch(0.32_0.1_283/0.6)_0%,transparent_70%)]" />
            <div className="relative mx-auto max-w-2xl space-y-6">
              <p className="font-display text-xl text-brand italic" lang="fr">
                « On commence ? »
              </p>
              <h2 id="final-cta-title" className="font-display text-display-xl text-balance">
                Your first conversation is five minutes away.
              </h2>
              <p className="text-pretty text-muted-foreground">
                Create a free account, tell us your level and say <span lang="fr">bonjour</span> to
                Camille.
              </p>
              <Button asChild size="xl" variant="brand">
                <Link href={AUTH_ROUTES.signUp}>
                  Start Learning <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
