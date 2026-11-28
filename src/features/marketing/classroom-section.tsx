import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

import { ClassroomDemo } from "./classroom-demo";
import { AUTH_ROUTES, SECTION_IDS } from "./content";
import { Reveal } from "./reveal";
import { SectionHeading } from "./section-heading";

export function ClassroomSection() {
  return (
    <section
      id={SECTION_IDS.classroom}
      aria-labelledby="classroom-title"
      className="scroll-mt-20 py-24 sm:py-28"
    >
      <div className="container-page space-y-12">
        <Reveal>
          <SectionHeading
            id="classroom-title"
            eyebrow="The AI classroom"
            title="Step inside the classroom."
            description="A video-call classroom built for speaking practice: your teacher on the left, a live transcript and a learning assistant on the right that catches mistakes, suggests better words and tracks your fluency."
          />
        </Reveal>
        <Reveal>
          <ClassroomDemo />
        </Reveal>
        <div className="flex flex-col items-center gap-3 text-center">
          <Button asChild size="lg">
            <Link href={AUTH_ROUTES.signUp}>
              Try it with your own voice <ArrowRight />
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            Free account · microphone required · camera optional
          </p>
        </div>
      </div>
    </section>
  );
}
