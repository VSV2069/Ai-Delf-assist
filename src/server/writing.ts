import "server-only";

import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";

import { wordCount } from "@/ai/evaluation/quotes";
import {
  buildWritingRequest,
  MIN_WORDS_FOR_WRITING,
  validateWriting,
  writingModelSchema,
  type WritingFeedback,
  type WritingModelOutput,
} from "@/ai/evaluation/writing-feedback";
import type { CefrLevel } from "@/domain/cefr";
import type { WritingRequest } from "@/domain/writing";
import { resolveAiProvider, type requireGemini } from "@/lib/env/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { textBackend, type StructuredGenerator } from "./ai-text";
import type { SessionUser } from "./auth/session";
import { ApiError } from "./http";
import { getMaterial } from "./learn";
import { getPreferences } from "./learner";
import { enforceRateLimit } from "./rate-limit";

export type WritingGenerator = (request: {
  model: string;
  instructions: string;
  input: string;
}) => Promise<WritingModelOutput | null>;

/** Same verified Responses call as the lesson reports. */
function sdkGenerator(apiKey: string, baseURL?: string): WritingGenerator {
  const client = new OpenAI({ apiKey, baseURL, maxRetries: 1, timeout: 60_000 });
  return async ({ model, instructions, input }) => {
    const response = await client.responses.parse({
      model,
      instructions,
      input,
      text: { format: zodTextFormat(writingModelSchema, "writing_feedback") },
      reasoning: { effort: "low" },
      max_output_tokens: 3000,
      store: false,
    });
    return response.output_parsed;
  };
}

/** Practice feedback on a written text — validated, never stored. */
export async function evaluateWriting(
  user: SessionUser,
  request: WritingRequest,
  dependencies: {
    generate?: (apiKey: string, baseURL?: string) => WritingGenerator;
    generateGemini?: (
      gemini: ReturnType<typeof requireGemini>,
    ) => StructuredGenerator<WritingModelOutput>;
  } = {},
): Promise<WritingFeedback> {
  const material = await getMaterial("writing", request.slug);
  if (!material || material.content.type !== "writing") {
    throw new ApiError("NOT_FOUND", "This writing task is not available.");
  }
  if (wordCount(request.text) < MIN_WORDS_FOR_WRITING) {
    throw new ApiError(
      "INVALID_REQUEST",
      `Write at least ${MIN_WORDS_FOR_WRITING} words to get feedback.`,
    );
  }
  const provider = resolveAiProvider();
  await enforceRateLimit(await createSupabaseServerClient(), "writingFeedback");
  const preferences = await getPreferences(user);
  const input = {
    level: material.level as CefrLevel,
    supportLanguage: preferences?.support_language === "fr" ? ("fr" as const) : ("en" as const),
    task: material.content,
    text: request.text,
  };
  const backend = textBackend(
    provider,
    writingModelSchema,
    { maxOutputTokens: 3000, timeoutMs: 60_000 },
    { openai: dependencies.generate ?? sdkGenerator, gemini: dependencies.generateGemini },
  );
  let raw: WritingModelOutput | null;
  try {
    raw = await backend.generate({ model: backend.model, ...buildWritingRequest(input) });
  } catch (error) {
    throw backend.toError(error);
  }
  const parsed = raw ? writingModelSchema.safeParse(raw) : null;
  if (!parsed?.success) {
    throw new ApiError("PROVIDER_ERROR", "Your feedback could not be generated. Please try again.");
  }
  return validateWriting(parsed.data, input);
}
