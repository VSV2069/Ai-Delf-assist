import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { synthesizeExamAudio } from "@/server/exam-audio";
import { ApiError, assertSameOrigin, handleRoute, requireApiUser } from "@/server/http";

/**
 * POST /api/sessions/:id/exam-audio — the DALF C2 audio document, read by an
 * AI voice from an original practice script. Returns audio only (no script).
 */
export const POST = handleRoute(
  "sessions:exam-audio",
  async (request: NextRequest, context: RouteContext<"/api/sessions/[id]/exam-audio">) => {
    assertSameOrigin(request);
    const user = await requireApiUser();
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new ApiError("NOT_FOUND", "Session not found.");
    const { audio, contentType } = await synthesizeExamAudio(user, id);
    return new NextResponse(audio, {
      status: 200,
      headers: { "content-type": contentType, "cache-control": "no-store" },
    });
  },
);
