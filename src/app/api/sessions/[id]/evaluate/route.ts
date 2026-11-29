import type { NextRequest } from "next/server";
import { z } from "zod";

import { evaluateRequestSchema } from "@/domain/reports";
import { evaluateSession } from "@/server/evaluation";
import {
  ApiError,
  assertSameOrigin,
  handleRoute,
  json,
  parseJsonBody,
  requireApiUser,
} from "@/server/http";

/** POST /api/sessions/:id/evaluate — writes the learning report once (idempotent). */
export const POST = handleRoute(
  "sessions:evaluate",
  async (request: NextRequest, context: RouteContext<"/api/sessions/[id]/evaluate">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Session not found.");
    const body = await parseJsonBody(request, evaluateRequestSchema);
    const result = await evaluateSession(user, id, body);
    return json({ report: { ready: true, created: result.created } }, result.created ? 201 : 200);
  },
);
