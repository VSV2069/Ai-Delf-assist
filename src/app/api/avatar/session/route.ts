import type { NextRequest } from "next/server";
import { z } from "zod";

import { mintAvatarSession } from "@/server/avatar";
import { assertSameOrigin, handleRoute, json, parseJsonBody, requireApiUser } from "@/server/http";

const bodySchema = z.object({ sessionId: z.uuid() });

/** POST /api/avatar/session — short-lived Simli session token (the API key stays here). */
export const POST = handleRoute("avatar:session", async (request: NextRequest) => {
  assertSameOrigin(request);
  const user = await requireApiUser();
  const { sessionId } = await parseJsonBody(request, bodySchema);
  return json({ avatar: await mintAvatarSession(user, sessionId) });
});
