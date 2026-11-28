import type { NextRequest } from "next/server";

import { createSessionSchema } from "@/domain/sessions";
import {
  assertSameOrigin,
  handleRoute,
  json,
  parseJsonBody,
  requireApiLearner,
} from "@/server/http";
import { createLearningSession } from "@/server/sessions";

/** POST /api/sessions — create a lesson, practice or placement session. */
export const POST = handleRoute("sessions:create", async (request: NextRequest) => {
  assertSameOrigin(request);
  const { user, profile } = await requireApiLearner();
  const input = await parseJsonBody(request, createSessionSchema);
  const session = await createLearningSession(user, profile.current_level, input);
  return json({ session }, 201);
});
