import type { NextRequest } from "next/server";
import { z } from "zod";

import { assertSameOrigin, handleRoute, json, parseJsonBody, requireApiUser } from "@/server/http";
import { mintRealtimeCredentials } from "@/server/realtime";

const bodySchema = z.object({ sessionId: z.uuid() });

/**
 * POST /api/realtime/client-secret — short-lived credential for the
 * browser's WebRTC connection to OpenAI Realtime. The permanent API key and
 * the composed instructions never leave the server.
 */
export const POST = handleRoute("realtime:client-secret", async (request: NextRequest) => {
  assertSameOrigin(request);
  const user = await requireApiUser();
  const { sessionId } = await parseJsonBody(request, bodySchema);
  const credentials = await mintRealtimeCredentials(user, sessionId);
  return json({ credentials });
});
