import "server-only";

import OpenAI from "openai";

import { buildSessionPlan } from "@/ai/conversation/instructions";
import type { SessionPlan } from "@/ai/conversation/types";
import { requireOpenAI } from "@/lib/env/server";
import { toOpenAIClientSecretRequest } from "@/lib/realtime/openai-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { buildConversationContext } from "./conversation-context";
import { buildExamSessionPlan } from "./exam-sessions";
import { ApiError } from "./http";
import { toProviderError } from "./openai-errors";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession, toSessionDto } from "./sessions";

/** What the browser needs to open its own WebRTC connection. Never the API key. */
export interface RealtimeCredentials {
  clientSecret: string;
  /** ISO timestamp after which the secret can no longer start a connection. */
  expiresAt: string;
  model: string;
  engineVersion: string;
  /** Client-side timing the classroom needs (pause nudges, speech speed). */
  plan: Pick<SessionPlan, "speechSpeed" | "pauses">;
}

type ClientSecrets = Pick<OpenAI["realtime"]["clientSecrets"], "create">;

export interface MintDependencies {
  /** Injected in tests; defaults to the official SDK client. */
  clientSecrets?: (apiKey: string, baseURL?: string) => ClientSecrets;
}

function sdkClientSecrets(apiKey: string, baseURL?: string): ClientSecrets {
  return new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 15_000 }).realtime.clientSecrets;
}

/**
 * Mints a short-lived OpenAI Realtime client secret for one of the learner's
 * own sessions. The teacher instructions are composed and locked server-side,
 * so the browser cannot change the teacher's behaviour or level.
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
  const openai = requireOpenAI();

  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "realtimeSecret");

  const plan =
    session.kind === "exam"
      ? await buildExamSessionPlan(user, session)
      : buildSessionPlan(await buildConversationContext(user, session));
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

  // Session metadata (shown to the learner and in admin aggregates). Best effort:
  // the credential is already minted, so a failure here must not block the lesson.
  const { error: metadataError } = await supabase
    .from("learning_sessions")
    .update({ realtime_model: openai.realtimeModel })
    .eq("id", session.id)
    .eq("user_id", user.id);
  if (metadataError)
    console.error(`[realtime] could not record model (code=${metadataError.code})`);

  return {
    clientSecret: response.value,
    expiresAt: new Date(response.expires_at * 1000).toISOString(),
    model: openai.realtimeModel,
    engineVersion: plan.engineVersion,
    plan: { speechSpeed: plan.speechSpeed, pauses: plan.pauses },
  };
}

export { toProviderError };
