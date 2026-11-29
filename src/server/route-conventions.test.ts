import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

import { RATE_LIMITS } from "./rate-limit";

/**
 * Static guard for the API rules in CLAUDE.md (Day 20 security audit): every
 * Route Handler is wrapped in handleRoute(), checks the origin, authenticates,
 * and every endpoint that spends provider money reaches a rate limit in the
 * service it calls. Reading the source keeps a new route from skipping a step.
 */
const ROOT = join(__dirname, "..");
const API_DIR = join(ROOT, "app", "api");

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routeFiles(path);
    return name === "route.ts" ? [path] : [];
  });
}

const routes = routeFiles(API_DIR).map((path) => ({
  name: relative(API_DIR, path).replace(/\/route\.ts$/, ""),
  source: readFileSync(path, "utf8"),
}));

/** Endpoints that call a provider (or write in bulk) and must be rate-limited. */
const RATE_LIMITED: Record<string, keyof typeof RATE_LIMITS> = {
  sessions: "createSession",
  "realtime/client-secret": "realtimeSecret",
  "sessions/[id]/evaluate": "evaluation",
  "sessions/[id]/exam-audio": "examAudio",
  "sessions/[id]/analyze-turn": "turnAnalysis",
  "sessions/[id]/messages": "transcriptSync",
  "learn/audio": "learnAudio",
  "learn/writing": "writingFeedback",
  "avatar/session": "avatarSession",
};

function serviceSources(source: string): string {
  const modules = [...source.matchAll(/from "@\/server\/([a-z-]+)"/g)]
    .map((match) => match[1]!)
    .filter((name) => name !== "http");
  return modules.map((name) => readFileSync(join(ROOT, "server", `${name}.ts`), "utf8")).join("\n");
}

describe("API route conventions", () => {
  it("finds the route handlers", () => {
    expect(routes.length).toBeGreaterThanOrEqual(12);
  });

  it.each(routes.map((route) => [route.name, route.source]))(
    "%s: handleRoute, same-origin check, authentication",
    (_name, source) => {
      expect(source).toMatch(/handleRoute\(/);
      // All API handlers mutate or spend: no GET handlers to forget a check on.
      expect(source).not.toMatch(/export (const|async function) (GET|HEAD)\b/);
      expect(source).toMatch(/assertSameOrigin\(/);
      expect(source).toMatch(/requireApi(User|Learner)\(/);
      // The order matters: origin before identity before reading the body.
      const origin = source.indexOf("assertSameOrigin(");
      const identity = source.search(/requireApi(User|Learner)\(/);
      expect(origin).toBeLessThan(identity);
      const body = source.indexOf("parseJsonBody(");
      if (body !== -1) expect(identity).toBeLessThan(body);
      // Secrets only through src/lib/env/server.ts; no edge runtime.
      expect(source).not.toMatch(/process\.env/);
      expect(source).not.toMatch(/runtime\s*=\s*["']edge["']/);
    },
  );

  it.each(Object.entries(RATE_LIMITED))("%s is rate-limited (%s)", (name, limit) => {
    const route = routes.find((candidate) => candidate.name === name);
    expect(route, name).toBeDefined();
    expect(serviceSources(route!.source)).toContain(`enforceRateLimit(`);
    expect(serviceSources(route!.source)).toContain(`"${limit}"`);
  });

  it("every configured limit is enforced somewhere", () => {
    expect(new Set(Object.values(RATE_LIMITED))).toEqual(new Set(Object.keys(RATE_LIMITS)));
  });

  it("the database accepts exactly the app's buckets and windows", () => {
    // consume_rate_limit() refuses unknown buckets and windows under a minute
    // (migration 20261129100400); both lists must move together.
    const migration = readFileSync(
      join(ROOT, "..", "supabase", "migrations", "20261129100400_rate_limit_buckets.sql"),
      "utf8",
    );
    const allowed = [...migration.matchAll(/^\s+'([a-z0-9_:.-]+)',?$/gm)].map((match) => match[1]);
    const buckets = Object.values(RATE_LIMITS).map((limit) => limit.bucket);
    expect(new Set(allowed)).toEqual(new Set(buckets));
    for (const limit of Object.values(RATE_LIMITS)) {
      expect(limit.windowSeconds).toBeGreaterThanOrEqual(60);
      expect(limit.windowSeconds).toBeLessThanOrEqual(86400);
    }
  });
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Sign-up, sign-in, sign-out and password reset are public by nature. */
const PUBLIC_ACTION_FILES = new Set(["features/auth/actions.ts"]);

const actionFiles = sourceFiles(ROOT)
  .map((path) => ({ name: relative(ROOT, path), source: readFileSync(path, "utf8") }))
  .filter((file) => file.source.startsWith('"use server"'));

describe("Server Action conventions", () => {
  it("finds the action modules", () => {
    expect(actionFiles.length).toBeGreaterThanOrEqual(6);
  });

  const exported = actionFiles
    .filter((file) => !PUBLIC_ACTION_FILES.has(file.name))
    .flatMap((file) =>
      file.source
        .split(/\n(?=export )/)
        .filter((chunk) => chunk.startsWith("export async function"))
        .map((chunk) => [`${file.name} ${chunk.match(/function (\w+)/)![1]}`, chunk] as const),
    );

  it.each(exported)("%s establishes identity on the server", (_name, body) => {
    expect(body).toMatch(/await require(User|OnboardedLearner|Admin)\(/);
  });
});
