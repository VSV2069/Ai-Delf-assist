import { Quote } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/brand/logo";
import { TeacherPortrait } from "@/components/teacher/teacher-portrait";
import { siteConfig } from "@/config/site";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-4 py-6 sm:px-10 sm:py-8">
        <Link href="/" className="w-fit rounded-md" aria-label={`${siteConfig.name} — home`}>
          <Logo />
        </Link>
        <main className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-sm">{children}</div>
        </main>
        <p className="text-center text-xs text-muted-foreground lg:text-left">
          © 2026 {siteConfig.name} ·{" "}
          <Link href="/privacy" className="hover:text-foreground">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="hover:text-foreground">
            Terms
          </Link>
        </p>
      </div>

      <aside className="dark relative hidden overflow-hidden bg-background text-foreground lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_60%_30%,oklch(0.32_0.1_283/0.55)_0%,transparent_70%)]" />
        <div className="relative flex justify-end">
          <span className="text-xs text-muted-foreground">Illustrated teacher</span>
        </div>
        <div className="relative flex flex-col items-center gap-8 text-center">
          <TeacherPortrait />
          <figure className="max-w-md space-y-4">
            <Quote className="mx-auto size-6 text-brand" aria-hidden="true" />
            <blockquote className="font-display text-display-md text-balance" lang="fr">
              « On apprend à parler en parlant. »
            </blockquote>
            <figcaption className="text-sm text-muted-foreground">
              Every lesson starts with your voice — Camille adapts to your level from the first
              word.
            </figcaption>
          </figure>
        </div>
        <ul className="relative grid grid-cols-3 gap-4 text-sm">
          {[
            ["A1 → C2", "every level"],
            ["Live", "voice conversation"],
            ["DELF & DALF", "exam simulations"],
          ].map(([title, caption]) => (
            <li key={title} className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
              <p className="font-semibold">{title}</p>
              <p className="text-xs text-muted-foreground">{caption}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
