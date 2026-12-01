import {
  ActivityHandling,
  EndSensitivity,
  Modality,
  type CreateAuthTokenParameters,
  type LiveConnectConfig,
} from "@google/genai";

import type { SessionPlan } from "@/ai/conversation/types";

import { CLASSROOM_NOTE_PREFIX, GEMINI_LIVE_API_VERSION } from "./gemini-protocol";

/**
 * Server-side mapping from the engine's provider-independent plan to a Gemini
 * Live session locked inside an ephemeral token (docs: "Ephemeral tokens in
 * Live API", read 2026-12-01; types from `@google/genai@3.6.1`). Imported by
 * server code only: it pulls runtime enums from the SDK.
 */
export interface GeminiLiveProviderConfig {
  model: string;
  voice: string;
}

export { GEMINI_LIVE_API_VERSION };

/** A token starts its one session within this window (SDK default: 60 s). */
export const GEMINI_NEW_SESSION_SECONDS = 60;
/**
 * Messages are accepted until this expiry (must be < 20 h). Resuming after the
 * server's ~10-minute connection reset reuses the same token; a longer lesson
 * mints a new one through the normal reconnect path.
 */
export const GEMINI_TOKEN_LIFETIME_SECONDS = 90 * 60;

/**
 * Silence before Gemini ends the learner's turn. Docs: ~800 ms default, longer
 * values add latency. Learners need more (owner feedback 2026-12-01: answers
 * were cut off), so we trade a little latency for not interrupting.
 */
export const LOW_EAGERNESS_SILENCE_MS = 2000;
export const MEDIUM_EAGERNESS_SILENCE_MS = 1600;

/** Most custom-vocabulary entries that help (docs: best results ≤ 100). */
const MAX_VOCABULARY = 100;

/**
 * Gemini has no system-role messages or speed parameter: steering notes arrive
 * as labelled user text, and the plan's speed becomes an instruction.
 */
export function geminiAdapterNotes(plan: Pick<SessionPlan, "speechSpeed">): string {
  const lines = [
    "Notes about this voice connection:",
    `- Text messages that start with "${CLASSROOM_NOTE_PREFIX}" come from the learning app, not from the learner. Follow them; never read them aloud and never mention them.`,
    "- Speak only French unless your instructions above allow the learner's support language.",
    '- Learners often pause in the middle of an answer to think or find a word. If what the learner said sounds unfinished (a sentence cut off, "euh…", "et…", "parce que…"), stay silent and let them continue. Reply only when their answer is complete, and build your reply on what they actually said.',
    "- Never cut the learner off to change the subject or ask a new question while they are still answering.",
  ];
  if (Math.abs(plan.speechSpeed - 1) >= 0.05) {
    const percent = Math.round(plan.speechSpeed * 100);
    lines.push(
      plan.speechSpeed < 1
        ? `- Speak slowly and clearly, at about ${percent}% of a normal native pace.`
        : `- Speak at a natural, slightly brisk pace (about ${percent}% of a normal native pace).`,
    );
  }
  return lines.join("\n");
}

/** The locked Live configuration (instructions, voice, transcription, turn-taking). */
export function toGeminiLiveConfig(
  plan: SessionPlan,
  config: GeminiLiveProviderConfig,
): LiveConnectConfig {
  const vocabulary = plan.transcriptionKeywords.slice(0, MAX_VOCABULARY);
  return {
    responseModalities: [Modality.AUDIO],
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voice } } },
    systemInstruction: `${plan.instructions}\n\n${geminiAdapterNotes(plan)}`,
    // Learner speech as text (no confidence scores are provided, so these turns
    // are never used to report mistakes — see src/ai/evaluation/quotes.ts).
    inputAudioTranscription: {
      languageCodes: [plan.language],
      ...(vocabulary.length > 0 ? { customVocabulary: vocabulary } : {}),
    },
    outputAudioTranscription: {},
    realtimeInputConfig: {
      // Detected end of speech is the end of the learner's turn, so be patient:
      // learners pause mid-sentence far longer than native speakers do.
      automaticActivityDetection: {
        endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
        silenceDurationMs:
          plan.turnDetection.eagerness === "low"
            ? LOW_EAGERNESS_SILENCE_MS
            : MEDIUM_EAGERNESS_SILENCE_MS,
      },
      activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
    },
    // Audio-only sessions otherwise end after 15 minutes (exams can be longer).
    contextWindowCompression: { slidingWindow: {} },
  };
}

/**
 * Token request: one session, started within a minute, with every field we
 * set locked, plus `tools` (so a leaked token can't add tools). The browser
 * may only add `sessionResumption` to resume after a connection reset.
 */
export function toGeminiTokenRequest(
  plan: SessionPlan,
  config: GeminiLiveProviderConfig,
  now: Date = new Date(),
): CreateAuthTokenParameters {
  return {
    config: {
      uses: 1,
      expireTime: new Date(now.getTime() + GEMINI_TOKEN_LIFETIME_SECONDS * 1000).toISOString(),
      newSessionExpireTime: new Date(
        now.getTime() + GEMINI_NEW_SESSION_SECONDS * 1000,
      ).toISOString(),
      liveConnectConstraints: { model: config.model, config: toGeminiLiveConfig(plan, config) },
      lockAdditionalFields: ["tools"],
    },
  };
}
