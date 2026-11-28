import { ClassroomSection } from "@/features/marketing/classroom-section";
import { ExamPrep } from "@/features/marketing/exam-prep";
import { Faq } from "@/features/marketing/faq";
import { Features } from "@/features/marketing/features";
import { FinalCta } from "@/features/marketing/final-cta";
import { Hero } from "@/features/marketing/hero";
import { HowItWorks } from "@/features/marketing/how-it-works";
import { Introduction } from "@/features/marketing/introduction";
import { Pricing } from "@/features/marketing/pricing";
import { ProgressPreview } from "@/features/marketing/progress-preview";

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Introduction />
      <HowItWorks />
      <ClassroomSection />
      <Features />
      <ExamPrep />
      <ProgressPreview />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
