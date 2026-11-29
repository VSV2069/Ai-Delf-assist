import type { NextRequest } from "next/server";

import { writingRequestSchema } from "@/domain/writing";
import { assertSameOrigin, handleRoute, json, parseJsonBody, requireApiUser } from "@/server/http";
import { evaluateWriting } from "@/server/writing";

/** POST /api/learn/writing — practice feedback on a written text (not stored). */
export const POST = handleRoute("learn:writing", async (request: NextRequest) => {
  assertSameOrigin(request);
  const user = await requireApiUser();
  const body = await parseJsonBody(request, writingRequestSchema);
  return json({ feedback: await evaluateWriting(user, body) });
});
