import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Exam simulation",
  robots: { index: false, follow: false },
};

/** Focused exam shell (no app sidebar). The page verifies the learner and the attempt. */
export default function ExamLayout({ children }: LayoutProps<"/exam">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-surface-sunken/60">
      <div className="border-b bg-background/85 backdrop-blur-md">
        <div className="container-page flex h-14 items-center justify-between">
          <Link href="/exams" className="rounded-md" aria-label="DELF AI Examiner — Exam Center">
            <Logo />
          </Link>
          <Link
            href="/exams"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden /> Exam Center
          </Link>
        </div>
      </div>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
