import "server-only";

import type { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

import { buildSessionPlan } from "@/ai/conversation/instructions";
import type { SessionPlan } from "@/ai/conversation/types";
import { resolveAiProvider, type requireGemini, type requireOpenAI } from "@/lib/env/server";
import { GEMINI_LIVE_API_VERSION, toGeminiTokenRequest } from "@/lib/realtime/gemini-session";
import { toOpenAIClientSecretRequest } from "@/lib/realtime/openai-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { buildConversationContext } from "./conversation-context";
import { buildExamSessionPlan } from "./exam-sessions";
import { geminiClient, toGeminiProviderError } from "./gemini";
import { ApiError } from "./http";
import { toProviderError } from "./openai-errors";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession, toSessionDto } from "./sessions";

/**
 * What the browser needs to open its own voice connection: a short-lived
 * secret (OpenAI client secret or Gemini ephemeral token). Never the API key,
 * never the composed instructions (they are locked inside the secret).
 */
export interface RealtimeCredentials {
  provider: "openai" | "gemini";
  clientSecret: string;
  /** Gemini only: the API version the token works with. */
  apiVersion?: string;
  /** ISO timestamp after which the secret can no longer start a connection. */
  expiresAt: string;
  model: string;
  engineVersion: string;
  /** Client-side timing the classroom needs (pause nudges, speech speed). */
  plan: Pick<SessionPlan, "speechSpeed" | "pauses">;
}

type ClientSecrets = Pick<OpenAI["realtime"]["clientSecrets"], "create">;
type GeminiTokens = Pick<GoogleGenAI["authTokens"], "create">;

export interface MintDependencies {
  /** Injected in tests; defaults to the official SDK clients. */
  clientSecrets?: (apiKey: string, baseURL?: string) => ClientSecrets;
  geminiTokens?: (apiKey: string, baseUrl?: string) => GeminiTokens;
  now?: () => Date;
}

function sdkClientSecrets(apiKey: string, baseURL?: string): ClientSecrets {
  return new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 15_000 }).realtime.clientSecrets;
}

function sdkGeminiTokens(apiKey: string, baseUrl?: string): GeminiTokens {
  return geminiClient(apiKey, { baseUrl, timeoutMs: 15_000 }).authTokens;
}

interface MintedSecret {
  provider: RealtimeCredentials["provider"];
  clientSecret: string;
  expiresAt: string;
  model: string;
  apiVersion?: string;
}

async function mintOpenAI(
  plan: SessionPlan,
  openai: ReturnType<typeof requireOpenAI>,
  dependencies: MintDependencies,
): Promise<MintedSecret> {
  const request = toOpenAIClientSecretRequest(plan, {
    model: openai.realtimeModel,
    voice: openai.voice,
    transcriptionModel: openai.transcriptionModel,
  });
  const createClientSecrets = dependencies.clientSecrets ?? sdkClientSecrets;
  let response: Awaited<ReturnType<ClientSecrets["create"]>>;
  try {
    response = await createClientSecrets(openai.apiKey, openai.baseURL).create(request);
  } catch (error) {
    throw toProviderError(error);
  }
  if (typeof response.value !== "string" || response.value.length === 0) {
    throw new ApiError("PROVIDER_ERROR", "The voice service returned an unexpected response.");
  }
  return {
    provider: "openai",
    clientSecret: response.value,
    expiresAt: new Date(response.expires_at * 1000).toISOString(),
    model: openai.realtimeModel,
  };
}

/**
 * Gemini Live: an ephemeral token for one session, with the model,
 * instructions, voice, transcription and turn-taking locked inside it.
 */
async function mintGemini(
  plan: SessionPlan,
  gemini: ReturnType<typeof requireGemini>,
  dependencies: MintDependencies,
): Promise<MintedSecret> {
  const request = toGeminiTokenRequest(
    plan,
    { model: gemini.liveModel, voice: gemini.liveVoice },
    (dependencies.now ?? (() => new Date()))(),
  );
  const tokens = (dependencies.geminiTokens ?? sdkGeminiTokens)(gemini.apiKey, gemini.baseUrl);
  let token: Awaited<ReturnType<GeminiTokens["create"]>>;
  try {
    token = await tokens.create(request);
  } catch (error) {
    throw toGeminiProviderError(error);
  }
  if (typeof token.name !== "string" || !token.name.startsWith("auth_tokens/")) {
    throw new ApiError("PROVIDER_ERROR", "The voice service returned an unexpected response.");
  }
  return {
    provider: "gemini",
    clientSecret: token.name,
    // The window to *start* the session; the session itself may last longer.
    expiresAt: token.newSessionExpireTime ?? request.config?.newSessionExpireTime ?? "",
    model: gemini.liveModel,
    apiVersion: GEMINI_LIVE_API_VERSION,
  };
}

/**
 * Mints a short-lived voice credential (OpenAI Realtime client secret or
 * Gemini Live ephemeral token) for one of the learner's own sessions. The
 * teacher instructions are composed and locked server-side, so the browser
 * cannot change the teacher's behaviour or level.
 */
export async function mintRealtimeCredentials(
  user: SessionUser,
  sessionId: string,
  dependencies: MintDependencies = {},
): Promise<RealtimeCredentials> {
  const session = toSessionDto(await getOwnSession(user, sessionId));
  if (session.status !== "created" && session.status !== "active") {
    throw new ApiError("INVALID_STATE", "This session has already ended.", {
      details: { status: session.status },
    });
  }

  // Fail fast (503 naming the env var) before consuming the learner's budget.
  const provider = resolveAiProvider();

  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "realtimeSecret");

  const plan =
    session.kind === "exam"
      ? await buildExamSessionPlan(user, session)
      : buildSessionPlan(await buildConversationContext(user, session));
  const minted =
    provider.name === "gemini"
      ? await mintGemini(plan, provider.gemini, dependencies)
      : await mintOpenAI(plan, provider.openai, dependencies);

  // Session metadata (shown to the learner and in admin aggregates). Best effort:
  // the credential is already minted, so a failure here must not block the lesson.
  const { error: metadataError } = await supabase
    .from("learning_sessions")
    .update({ realtime_model: minted.model })
    .eq("id", session.id)
    .eq("user_id", user.id);
  if (metadataError)
    console.error(`[realtime] could not record model (code=${metadataError.code})`);

  return {
    ...minted,
    engineVersion: plan.engineVersion,
    plan: { speechSpeed: plan.speechSpeed, pauses: plan.pauses },
  };
}

export { toProviderError };
