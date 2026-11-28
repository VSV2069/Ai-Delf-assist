import "server-only";

import OpenAI, { APIConnectionError, APIError } from "openai";

import { buildSessionPlan } from "@/ai/conversation/instructions";
import type { SessionPlan } from "@/ai/conversation/types";
import { requireOpenAI } from "@/lib/env/server";
import { toOpenAIClientSecretRequest } from "@/lib/realtime/openai-session";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { buildConversationContext } from "./conversation-context";
import { ApiError } from "./http";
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

  const context = await buildConversationContext(user, session);
  const plan = buildSessionPlan(context);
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

/** Maps SDK failures to user-safe errors; logs only status/code, never bodies. */
export function toProviderError(error: unknown): ApiError {
  if (error instanceof APIConnectionError) {
    console.error("[realtime] provider unreachable");
    return new ApiError(
      "PROVIDER_ERROR",
      "The voice service is unreachable right now. Please try again.",
    );
  }
  if (error instanceof APIError) {
    console.error(
      `[realtime] provider error (status=${error.status ?? "none"}, code=${error.code ?? "none"})`,
    );
    if (error.status === 429) {
      return new ApiError("RATE_LIMITED", "The voice service is busy. Please try again shortly.", {
        headers: { "retry-after": "30" },
        details: { retryAfterSeconds: 30 },
      });
    }
    if (error.status === 401 || error.status === 403) {
      return new ApiError("NOT_CONFIGURED", "The voice service is not configured correctly.");
    }
    return new ApiError("PROVIDER_ERROR", "The voice service could not start a session.");
  }
  console.error("[realtime] unexpected provider failure");
  return new ApiError("PROVIDER_ERROR", "The voice service could not start a session.");
}
