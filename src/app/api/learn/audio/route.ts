import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { assertSameOrigin, handleRoute, parseJsonBody, requireApiUser } from "@/server/http";
import { synthesizeMaterialAudio } from "@/server/learn-audio";

const bodySchema = z.object({
  kind: z.enum(["listening", "pronunciation"]),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(120),
});

/** POST /api/learn/audio — AI-voiced recording of an original practice script (audio only). */
export const POST = handleRoute("learn:audio", async (request: NextRequest) => {
  assertSameOrigin(request);
  await requireApiUser();
  const { kind, slug } = await parseJsonBody(request, bodySchema);
  const { audio, contentType } = await synthesizeMaterialAudio(kind, slug);
  return new NextResponse(audio, {
    status: 200,
    headers: { "content-type": contentType, "cache-control": "no-store" },
  });
});
