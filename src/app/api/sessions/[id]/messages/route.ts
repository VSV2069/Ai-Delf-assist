import type { NextRequest } from "next/server";
import { z } from "zod";

import { transcriptBatchSchema } from "@/domain/transcripts";
import {
  ApiError,
  assertSameOrigin,
  handleRoute,
  json,
  parseJsonBody,
  requireApiUser,
} from "@/server/http";
import { saveTranscriptBatch } from "@/server/transcripts";

/**
 * POST /api/sessions/:id/messages — idempotent, batched transcript storage.
 * Returns `{ storageEnabled: false, stored: 0 }` when the learner keeps
 * transcripts off (not an error: the client stops sending).
 */
export const POST = handleRoute(
  "sessions:messages",
  async (request: NextRequest, context: RouteContext<"/api/sessions/[id]/messages">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Session not found.");
    const batch = await parseJsonBody(request, transcriptBatchSchema);
    return json(await saveTranscriptBatch(user, id, batch));
  },
);
