import type { NextRequest } from "next/server";
import { z } from "zod";

import { analyzeTurnRequestSchema } from "@/domain/live-notes";
import {
  ApiError,
  assertSameOrigin,
  handleRoute,
  json,
  parseJsonBody,
  requireApiUser,
} from "@/server/http";
import { analyzeTurn } from "@/server/turn-analysis";

/** POST /api/sessions/:id/analyze-turn — live notes for one learner turn (not stored). */
export const POST = handleRoute(
  "sessions:analyze-turn",
  async (request: NextRequest, context: RouteContext<"/api/sessions/[id]/analyze-turn">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Session not found.");
    const body = await parseJsonBody(request, analyzeTurnRequestSchema);
    return json({ notes: await analyzeTurn(user, id, body) });
  },
);
