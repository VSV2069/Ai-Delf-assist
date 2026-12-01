import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocument } from "@/features/marketing/legal-document";
import { aiDisclosure } from "@/lib/env/ai-disclosure";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How DELF AI Examiner handles your voice, transcripts and learning data.",
};

export default function PrivacyPage() {
  // The AI provider is chosen per deployment (OpenAI or Google's Gemini API).
  const { processor, freeTierNotice } = aiDisclosure();
  const provider = processor ?? "our AI provider";
  const short = processor === "Google (Gemini API)" ? "Google" : (processor ?? "the AI provider");
  return (
    <LegalDocument
      title="Privacy"
      updated="1 December 2026"
      intro={
        <p>
          You practise speaking with us, so we handle personal data that deserves care: your voice
          and what you say. This page explains, in plain language, what we collect, why, and the
          controls you have.
        </p>
      }
    >
      <section>
        <h2>The short version</h2>
        <ul>
          <li>We do not store recordings of your voice. Audio is streamed, not saved.</li>
          <li>Your camera is optional. Video is processed on your device and never uploaded.</li>
          <li>You choose whether transcripts are kept. You can delete everything at any time.</li>
          <li>We never infer emotions, personality or other sensitive traits from your face.</li>
          <li>We do not sell your data and we do not use advertising trackers.</li>
        </ul>
      </section>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Account details</strong> — your email address, display name and a securely
            hashed password, used to sign you in.
          </li>
          <li>
            <strong>Learning profile</strong> — your current and target level, goals, difficulties
            and preferences, used to adapt your teacher.
          </li>
          <li>
            <strong>Session data</strong> — when a session started and ended, the mode and topic,
            speaking statistics (such as speaking time and pauses), detected language mistakes and
            your reports.
          </li>
          <li>
            <strong>Transcripts</strong> — the text of your conversations, only if transcript
            storage is switched on in your settings (on by default so your reports can quote what
            you said).
          </li>
          <li>
            <strong>Essential cookies</strong> — to keep you signed in. We do not use advertising or
            cross-site tracking cookies.
          </li>
        </ul>
      </section>

      <section>
        <h2>How a conversation works</h2>
        <p>
          When you speak in the classroom or in an exam simulation, your browser streams audio
          directly to {provider === "our AI provider" ? provider : `our AI provider, ${provider}`},
          over an encrypted connection. {short} generates your teacher’s spoken replies and a text
          transcript, under its API data-usage terms. Our servers never receive or store the raw
          audio. The short-lived credential your browser uses for this connection is created by our
          server, locked to this lesson’s settings, and must be used within minutes; our permanent
          API keys never leave our servers.
        </p>
        {freeTierNotice ? (
          <p>
            <strong>Free tier.</strong> This deployment uses Google’s free (unpaid) Gemini API tier.
            Under Google’s terms for unpaid services, Google may use what is sent and generated to
            provide, improve and develop its products, and human reviewers may read it (after Google
            disconnects it from our account). Please don’t share personal or sensitive information
            in lessons or simulations. A notice is shown before each lesson and simulation.
          </p>
        ) : null}
        <p>
          During a lesson, a sentence you finish may be sent once as text to {short} for the live
          notes in the assistant panel (not stored). In the Learning Center, a writing exercise you
          submit is sent once to {short} for feedback and is not saved, and recordings you make of
          yourself stay in your browser.{" "}
          {processor === "OpenAI"
            ? "If you ask “How is my pronunciation?”, the voice model gives its impression of what it heard; it is shown once and not stored. "
            : null}
          After a lesson or an exam simulation, our server sends the text transcript to {short} once
          to write your feedback report (for simulations, a rating against each criterion of the
          grid){processor === "OpenAI" ? ", asking OpenAI not to keep the request" : ""}. If
          transcript storage is off, your browser sends the transcript for this single purpose and
          it is not saved; the report then contains no quotes of what you said. Detected mistakes
          (the short phrase and its correction) are saved so your progress can be tracked, and you
          can delete them with your learning data at any time. Reports and exam ratings are practice
          feedback, never an official result.
        </p>
      </section>

      <section>
        <h2>Your camera</h2>
        <p>
          The camera is never required. If you switch it on, the video stays in your browser: it
          shows your own preview and, only if you opt in, powers simple on-device measurements —
          whether your face is in the frame, roughly where you are facing, and whether your lips
          move while you speak. They run in your browser with Google’s open-source MediaPipe model,
          which we serve ourselves; its built-in usage logging is blocked, so no image, measurement
          or log leaves your device during analysis. Only a few aggregated, neutral percentages (for
          example “face in frame 92 % of the time”) can be saved with a lesson report. We never read
          expressions, and nothing about your feelings, attention or personality is inferred. Camera
          measurements are never used in exams or for any score, and you can switch them off
          instantly during a lesson.
        </p>
      </section>

      <section>
        <h2>Who processes data for us</h2>
        <ul>
          <li>
            <strong>Supabase</strong> — database, authentication and file storage.
          </li>
          {processor === "Google (Gemini API)" ? (
            <li>
              <strong>Google (Gemini API)</strong> — real-time speech, transcription, language
              analysis and text-to-speech
              {freeTierNotice ? " (free tier: see “How a conversation works”)" : ""}.
            </li>
          ) : processor === "OpenAI" ? (
            <li>
              <strong>OpenAI</strong> — real-time speech, transcription, language analysis and
              text-to-speech.
            </li>
          ) : (
            <li>
              <strong>OpenAI or Google (Gemini API)</strong>, depending on how this deployment is
              configured — real-time speech, transcription, language analysis and text-to-speech.
            </li>
          )}
          <li>
            <strong>Vercel</strong> — hosting of the web application.
          </li>
          <li>
            <strong>Avatar provider</strong> — the default animated teacher is drawn in your browser
            and sends nothing anywhere. When a realistic video teacher is enabled, the provider
            receives your teacher’s generated audio to animate the face. It does not receive your
            voice or your camera.
          </li>
        </ul>
      </section>

      <section>
        <h2>Administrators</h2>
        <p>
          A small number of authorised administrators operate the service. To support you and keep
          the service safe they can see account information: your email address, sign-up and last
          sign-in dates, whether your email is confirmed, your level and learning goal, your privacy
          choices, and the dates and number of your sessions.
        </p>
        <p>
          Administrators cannot see your transcripts, reports, detected mistakes, voice or video.
          Every administrator action — including opening your account record — is recorded in an
          audit log.
        </p>
      </section>

      <section>
        <h2>Your controls</h2>
        <ul>
          <li>Turn transcript storage on or off at any time.</li>
          <li>Opt in or out of camera measurements.</li>
          <li>Choose how long conversation transcripts are kept.</li>
          <li>Delete all your learning data, or your whole account.</li>
        </ul>
        <p>
          These controls live in your account settings. Deleting your account permanently removes
          your profile, sessions, transcripts, reports and vocabulary progress.
        </p>
      </section>

      <section>
        <h2>How long we keep data</h2>
        <p>
          Your data is kept until you delete it or your account. Conversation transcripts are also
          deleted automatically once the retention period you choose in your settings expires.
          Backups held by our database provider are rotated on its standard schedule.
        </p>
      </section>

      <section>
        <h2>Security</h2>
        <p>
          All traffic is encrypted in transit. Every database table is protected by row-level
          security so that each account can only ever read its own records, and provider secrets are
          kept on our servers only.
        </p>
      </section>

      <section>
        <h2>Age</h2>
        <p>
          DELF AI Examiner is intended for learners aged 16 and over. Younger learners should use it
          only with a parent or guardian’s permission and supervision.
        </p>
      </section>

      <section>
        <h2>Changes</h2>
        <p>
          If we change how we handle your data, we will update this page and tell you in the app
          before the change applies. See also our <Link href="/terms">terms of use</Link>.
        </p>
      </section>
    </LegalDocument>
  );
}
