import "server-only";

import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { siteConfig } from "@/config/site";
import { getSupabasePublicConfig } from "@/lib/env/public";
import { MissingConfigurationError } from "@/lib/env/server";

import { getSessionUser, type SessionUser } from "./auth/session";
import { getProfile, type Profile } from "./profiles";

export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "ONBOARDING_REQUIRED"
  | "NOT_FOUND"
  | "INVALID_REQUEST"
  | "INVALID_STATE"
  | "RATE_LIMITED"
  | "NOT_CONFIGURED"
  | "PROVIDER_ERROR"
  | "INTERNAL";

const STATUS: Record<ApiErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  ONBOARDING_REQUIRED: 403,
  NOT_FOUND: 404,
  INVALID_REQUEST: 400,
  INVALID_STATE: 409,
  RATE_LIMITED: 429,
  NOT_CONFIGURED: 503,
  PROVIDER_ERROR: 502,
  INTERNAL: 500,
};

/** Expected, user-safe API failure. `message` is shown to learners. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly details?: Record<string, unknown>;
  readonly headers?: Record<string, string>;

  constructor(
    code: ApiErrorCode,
    message: string,
    options: { details?: Record<string, unknown>; headers?: Record<string, string> } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = options.details;
    this.headers = options.headers;
  }
}

export function errorResponse(error: ApiError): NextResponse {
  return NextResponse.json(
    {
      error: {
        code: error.code,
        message: error.message,
        ...(error.details ? { details: error.details } : {}),
      },
    },
    { status: STATUS[error.code], headers: { "cache-control": "no-store", ...error.headers } },
  );
}

export function json<T>(body: T, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

/** Wraps a route handler: maps known errors to the envelope, hides the rest. */
export function handleRoute<Args extends unknown[]>(
  name: string,
  handler: (...args: Args) => Promise<NextResponse>,
): (...args: Args) => Promise<NextResponse> {
  return async (...args: Args) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) return errorResponse(error);
      if (error instanceof MissingConfigurationError) {
        return errorResponse(
          new ApiError("NOT_CONFIGURED", "This feature is not configured on this deployment yet.", {
            details: { missing: error.missing },
          }),
        );
      }
      const code =
        error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
      console.error(`[api:${name}] unexpected failure (code=${code})`);
      return errorResponse(new ApiError("INTERNAL", "Something went wrong. Please try again."));
    }
  };
}

/**
 * CSRF defence for cookie-authenticated POSTs: the Origin header must be our
 * own site (browsers always send it on POST).
 */
export function assertSameOrigin(request: NextRequest): void {
  const origin = request.headers.get("origin");
  const allowed = new Set([request.nextUrl.origin, new URL(siteConfig.url).origin]);
  if (!origin || !allowed.has(origin)) {
    throw new ApiError("FORBIDDEN", "Cross-site requests are not allowed.");
  }
}

export async function parseJsonBody<Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema,
): Promise<z.output<Schema>> {
  let body: unknown;
  try {
    const text = await request.text();
    body = text.length === 0 ? {} : JSON.parse(text);
  } catch {
    throw new ApiError("INVALID_REQUEST", "The request body must be valid JSON.");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError("INVALID_REQUEST", "Some fields are invalid.", {
      details: { fieldErrors: z.flattenError(parsed.error).fieldErrors },
    });
  }
  return parsed.data;
}

/** Verified user for API routes (401 JSON instead of a redirect). */
export async function requireApiUser(): Promise<SessionUser> {
  if (!getSupabasePublicConfig()) {
    throw new ApiError("NOT_CONFIGURED", "Accounts are not available on this deployment yet.");
  }
  const user = await getSessionUser();
  if (!user) throw new ApiError("UNAUTHENTICATED", "Please sign in again.");
  return user;
}

export async function requireApiLearner(): Promise<{
  user: SessionUser;
  profile: Profile & { current_level: NonNullable<Profile["current_level"]> };
}> {
  const user = await requireApiUser();
  const profile = await getProfile(user);
  if (!profile?.onboarding_completed_at || !profile.current_level) {
    throw new ApiError("ONBOARDING_REQUIRED", "Finish setting up your learning profile first.");
  }
  return {
    user,
    profile: profile as Profile & { current_level: NonNullable<Profile["current_level"]> },
  };
}
