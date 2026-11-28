import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument } from "@/features/marketing/legal-document";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for using DELF AI Examiner.",
};

export default function TermsPage() {
  return (
    <LegalDocument
      title="Terms of use"
      updated="28 November 2026"
      intro={
        <p>
          These terms explain what you can expect from {siteConfig.name} and what we expect from
          you. By creating an account you agree to them.
        </p>
      }
    >
      <section>
        <h2>The service</h2>
        <p>
          {siteConfig.name} is an AI-powered tool for practising French and preparing for the DELF
          and DALF speaking tests. Your teacher is an AI system, not a human, and it will always say
          so if you ask.
        </p>
      </section>

      <section>
        <h2>Not an official exam</h2>
        <p>{siteConfig.examDisclaimer}</p>
        <p>
          {siteConfig.name} is not affiliated with France Éducation international or the French
          Ministry of Education.
        </p>
      </section>

      <section>
        <h2>AI can make mistakes</h2>
        <p>
          Corrections, explanations and scores are generated automatically. They are designed to be
          careful — reports quote what you said and flag uncertain speech recognition — but they can
          still be wrong. Use your judgement, and check important points with a qualified teacher.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <ul>
          <li>
            Keep your sign-in details private; you are responsible for activity on your account.
          </li>
          <li>Provide accurate information and keep your email address up to date.</li>
          <li>You can close your account at any time from your settings.</li>
        </ul>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <ul>
          <li>Use the service for language learning.</li>
          <li>Do not try to access other people’s data or disrupt the service.</li>
          <li>Do not use the classroom to produce harmful, hateful or illegal content.</li>
          <li>Do not resell access or scrape the service.</li>
        </ul>
      </section>

      <section>
        <h2>Early access and pricing</h2>
        <p>
          The service is in early access. Accounts are currently free and paid plans are not on
          sale. Features and limits may change while we improve the product; we will tell you before
          any paid plan applies to your account.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          Your transcripts and learning data belong to you. You give us permission to process them
          only to provide the service to you, as described in our{" "}
          <Link href="/privacy">privacy page</Link>.
        </p>
      </section>

      <section>
        <h2>Availability</h2>
        <p>
          We work to keep the service reliable, but it depends on third-party providers and may
          occasionally be unavailable. We may suspend accounts that break these terms.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          If we update these terms we will change the date above and let you know in the app before
          the changes take effect.
        </p>
      </section>
    </LegalDocument>
  );
}
