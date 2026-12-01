import "server-only";

import { ThinkingLevel } from "@google/genai";
import { z } from "zod";

import type { AiProvider, requireGemini } from "@/lib/env/server";

import { geminiClient, isRetryableGeminiError, toGeminiProviderError } from "./gemini";
import type { ApiError } from "./http";
import { toProviderError } from "./openai-errors";

/** One structured-output call: instructions + input → JSON matching the schema (or null). */
export type StructuredGenerator<T> = (request: {
  model: string;
  instructions: string;
  input: string;
}) => Promise<T | null>;

export interface StructuredOptions {
  maxOutputTokens: number;
  timeoutMs: number;
}

/** Where a feature's structured output comes from, for the configured provider. */
export interface TextBackend<T> {
  generate: StructuredGenerator<T>;
  model: string;
  toError: (error: unknown) => ApiError;
}

type JsonSchema = { [key: string]: unknown };

const SAFE_INTEGER_BOUNDS = new Set([Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER]);

/**
 * Zod's JSON Schema, adapted to the subset Gemini's structured output accepts
 * (docs "Structured outputs" → JSON schema support, read 2026-12-01): nullable
 * values use a type array (`["integer", "null"]`) instead of `anyOf`, and the
 * `$schema` marker and Zod's safe-integer bounds are dropped.
 */
export function toGeminiJsonSchema(schema: z.ZodType): JsonSchema {
  return simplify(z.toJSONSchema(schema)) as JsonSchema;
}

function simplify(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(simplify);
  if (!node || typeof node !== "object") return node;
  const source = node as JsonSchema;
  const anyOf = source.anyOf;
  if (Array.isArray(anyOf) && anyOf.length === 2) {
    const nullIndex = anyOf.findIndex((option) => (option as JsonSchema)?.type === "null");
    const other = anyOf[1 - nullIndex] as JsonSchema | undefined;
    if (nullIndex !== -1 && other && typeof other.type === "string") {
      const { anyOf: _drop, ...rest } = source;
      void _drop;
      return simplify({ ...rest, ...other, type: [other.type, "null"] });
    }
  }
  const out: JsonSchema = {};
  for (const [key, value] of Object.entries(source)) {
    if (key === "$schema") continue;
    if ((key === "minimum" || key === "maximum") && SAFE_INTEGER_BOUNDS.has(value as number)) {
      continue;
    }
    out[key] = simplify(value);
  }
  return out;
}

/**
 * Gemini `models.generateContent` with JSON output constrained by the schema
 * (SDK `GenerateContentConfig.responseJsonSchema`, `@google/genai@3.6.1`).
 * The caller validates the parsed value with the same Zod schema.
 */
export function geminiStructuredGenerator<T>(
  gemini: ReturnType<typeof requireGemini>,
  schema: z.ZodType<T>,
  options: StructuredOptions & {
    /** Reports which model actually answered (the fallback after overloads). */
    onModel?: (model: string) => void;
  },
): StructuredGenerator<T> {
  const client = geminiClient(gemini.apiKey, {
    baseUrl: gemini.baseUrl,
    timeoutMs: options.timeoutMs,
    retries: 2,
  });
  const responseJsonSchema = toGeminiJsonSchema(schema);
  const call = (model: string, instructions: string, input: string, primary: boolean) =>
    client.models.generateContent({
      model,
      contents: input,
      config: {
        systemInstruction: instructions,
        responseMimeType: "application/json",
        responseJsonSchema,
        maxOutputTokens: options.maxOutputTokens,
        // Gemini 3.8 Flash supports low/medium/high (not minimal); the fallback
        // uses its own default thinking.
        ...(primary ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
      },
    });
  return async ({ model, instructions, input }) => {
    let response: Awaited<ReturnType<typeof call>>;
    try {
      response = await call(model, instructions, input, true);
      options.onModel?.(model);
    } catch (error) {
      // Still overloaded after the retries: a real, smaller Gemini model answers
      // instead (recorded as the report's model — never a simulated report).
      const fallback = gemini.textFallbackModel;
      if (!isRetryableGeminiError(error) || !fallback || fallback === model) throw error;
      console.error("[evaluation] gemini overloaded, using the fallback model");
      response = await call(fallback, instructions, input, false);
      options.onModel?.(fallback);
    }
    const text = response.text;
    if (!text) return null;
    try {
      return JSON.parse(text) as T;
    } catch {
      return null;
    }
  };
}

export interface TextBackendFactories<T> {
  /** The feature's verified OpenAI Responses call (injectable in tests). */
  openai: (apiKey: string, baseURL?: string) => StructuredGenerator<T>;
  /** Injectable in tests; defaults to `geminiStructuredGenerator`. */
  gemini?: (gemini: ReturnType<typeof requireGemini>) => StructuredGenerator<T>;
}

/** Picks the configured provider's generator, model and error mapping. */
export function textBackend<T>(
  provider: AiProvider,
  schema: z.ZodType<T>,
  options: StructuredOptions & {
    openaiModel?: (openai: Extract<AiProvider, { name: "openai" }>["openai"]) => string;
  },
  factories: TextBackendFactories<T>,
): TextBackend<T> {
  if (provider.name === "gemini") {
    const gemini = provider.gemini;
    let used = gemini.textModel;
    return {
      generate: (
        factories.gemini ??
        ((config) =>
          geminiStructuredGenerator(config, schema, {
            ...options,
            onModel: (model) => (used = model),
          }))
      )(gemini),
      get model() {
        return used;
      },
      toError: (error) => toGeminiProviderError(error, "evaluation"),
    };
  }
  const openai = provider.openai;
  return {
    generate: factories.openai(openai.apiKey, openai.baseURL),
    model: options.openaiModel?.(openai) ?? openai.analysisModel,
    toError: (error) => toProviderError(error, "evaluation"),
  };
}
