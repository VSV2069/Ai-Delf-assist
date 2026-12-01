import "server-only";

import { z } from "zod";

import type { AvatarKind } from "@/lib/avatar/types";
import { getServerEnv, requireSimli, type ServerEnv } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { enforceRateLimit } from "./rate-limit";
import { getOwnSession } from "./sessions";

/**
 * Avatar provider selection and Simli session minting.
 *
 * Verified against the official `simli-client@3.2.0` SDK (types + source):
 * `generateSimliSessionToken` POSTs the session config as JSON to
 * `{base}/compose/token` with the `x-simli-api-key` header and returns
 * `{ session_token, warnings }`; `generateIceServers` GETs `{base}/compose/ice`.
 * We make the same two calls server-side so the API key never reaches the
 * browser; the browser SDK only receives the session token.
 */
export function preferredAvatar(env: ServerEnv = getServerEnv()): AvatarKind {
  if (env.AVATAR_PROVIDER === "simli" && env.SIMLI_API_KEY && env.SIMLI_FACE_ID) return "simli";
  // "none" and the not-yet-supported "tavus" use the built-in animated teacher.
  // The photorealistic portrait becomes the default once its asset is added
  // (public/avatar/camille.{webp,json}, from `npm run avatar:landmarks`).
  return "three_d";
}

const tokenSchema = z.object({
  session_token: z.string().min(1),
  warnings: z.array(z.string()).optional(),
});
const iceSchema = z
  .array(
    z.object({
      urls: z.union([z.string(), z.array(z.string())]),
      username: z.string().optional(),
      credential: z.string().optional(),
    }),
  )
  .min(1);

export interface AvatarSession {
  provider: "simli";
  sessionToken: string;
  /** Null → the SDK uses its own default STUN server. */
  iceServers: z.infer<typeof iceSchema> | null;
}

export async function mintAvatarSession(
  user: SessionUser,
  sessionId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AvatarSession> {
  const session = await getOwnSession(user, sessionId);
  if (session.status !== "created" && session.status !== "active") {
    throw new ApiError("INVALID_STATE", "This session has already ended.");
  }
  const simli = requireSimli();
  const supabase = await createSupabaseServerClient();
  await enforceRateLimit(supabase, "avatarSession");

  let tokenResponse: Response;
  try {
    tokenResponse = await fetchImpl(`${simli.baseURL}/compose/token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-simli-api-key": simli.apiKey },
      body: JSON.stringify({
        faceId: simli.faceId,
        handleSilence: true,
        // A lesson is at most ~30 minutes; idle sessions close quickly.
        maxSessionLength: 1800,
        maxIdleTime: 120,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError("PROVIDER_ERROR", "The video avatar service is unreachable right now.");
  }
  if (!tokenResponse.ok) {
    console.error(`[avatar] simli token failed (status=${tokenResponse.status})`);
    throw tokenResponse.status === 401 || tokenResponse.status === 403
      ? new ApiError("NOT_CONFIGURED", "The video avatar service is not configured correctly.")
      : new ApiError("PROVIDER_ERROR", "The video avatar could not start.");
  }
  const token = tokenSchema.safeParse(await tokenResponse.json().catch(() => null));
  if (!token.success) throw new ApiError("PROVIDER_ERROR", "The video avatar could not start.");

  let iceServers: AvatarSession["iceServers"] = null;
  try {
    const iceResponse = await fetchImpl(`${simli.baseURL}/compose/ice`, {
      method: "GET",
      headers: { "Content-Type": "application/json", "x-simli-api-key": simli.apiKey },
      signal: AbortSignal.timeout(10_000),
    });
    const ice = iceSchema.safeParse(iceResponse.ok ? await iceResponse.json() : null);
    if (ice.success) iceServers = ice.data;
  } catch {
    // Same behaviour as the SDK: fall back to its default STUN server.
  }

  return { provider: "simli", sessionToken: token.data.session_token, iceServers };
}
