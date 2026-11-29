import type * as React from "react";

interface LegalDocumentProps {
  title: string;
  updated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}

/** Readable long-form layout for policy pages. */
export function LegalDocument({ title, updated, intro, children }: LegalDocumentProps) {
  return (
    <div className="container-page">
      <article className="mx-auto max-w-3xl py-16 sm:py-20">
        <header className="space-y-4 border-b pb-10">
          <p className="text-xs font-semibold tracking-[0.14em] text-brand uppercase">Legal</p>
          <h1 className="font-display text-display-xl">{title}</h1>
          <p className="text-sm text-muted-foreground">Last updated {updated}</p>
          <div className="text-lg text-pretty text-muted-foreground">{intro}</div>
        </header>
        <div className="space-y-10 pt-10 text-[0.9375rem] leading-relaxed [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:decoration-2 [&_h2]:font-display [&_h2]:text-display-md [&_li]:pl-1 [&_p]:text-pretty [&_section]:space-y-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-muted-foreground">
          {children}
        </div>
      </article>
    </div>
  );
}
