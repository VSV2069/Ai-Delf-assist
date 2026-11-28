import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";
import { siteConfig } from "@/config/site";

import { AUTH_ROUTES, SECTION_IDS } from "./content";

const FOOTER_GROUPS = [
  {
    title: "Product",
    links: [
      { label: "How it works", href: `/#${SECTION_IDS.howItWorks}` },
      { label: "AI classroom", href: `/#${SECTION_IDS.classroom}` },
      { label: "Learning features", href: `/#${SECTION_IDS.features}` },
      { label: "Progress tracking", href: `/#${SECTION_IDS.progress}` },
    ],
  },
  {
    title: "Exams",
    links: [
      { label: "DELF A1 – B2", href: `/#${SECTION_IDS.exams}` },
      { label: "DALF C1 – C2", href: `/#${SECTION_IDS.exams}` },
      { label: "Pricing", href: `/#${SECTION_IDS.pricing}` },
      { label: "FAQ", href: `/#${SECTION_IDS.faq}` },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Create an account", href: AUTH_ROUTES.signUp },
      { label: "Sign in", href: AUTH_ROUTES.signIn },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface-sunken">
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[1.3fr_2fr]">
        <div className="max-w-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-lg font-semibold">{siteConfig.name}</span>
          </div>
          <p className="font-display text-lg text-foreground/80 italic">{siteConfig.tagline}</p>
          <p className="text-sm text-pretty text-muted-foreground">{siteConfig.examDisclaimer}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOTER_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="space-y-3">
              <h2 className="text-sm font-semibold">{group.title}</h2>
              <ul className="space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 {siteConfig.name}. All rights reserved.</p>
          <p>
            DELF and DALF are official diplomas of the French Ministry of Education. Not affiliated
            with France Éducation international.
          </p>
        </div>
      </div>
    </footer>
  );
}
