import type { NextRequest } from "next/server";
import { z } from "zod";

import { ApiError, assertSameOrigin, handleRoute, json, requireApiUser } from "@/server/http";
import { transitionSession } from "@/server/sessions";

/** POST /api/sessions/:id/complete — move the session to "completed" (idempotent). */
export const POST = handleRoute(
  "sessions:complete",
  async (request: NextRequest, context: RouteContext<"/api/sessions/[id]/complete">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Session not found.");
    const session = await transitionSession(user, id, "completed");
    return json({ session });
  },
);
