#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Local demo: `npm run demo`, then open http://localhost:3000.
//
// Runs the real app (next dev) against the in-memory test stand-in
// (tests/e2e/mock-supabase.mjs), which plays Supabase Auth/PostgREST and the
// server-side OpenAI endpoints. It creates one sample account with
// SYNTHETIC history, mistakes and admin access. Every page shows a
// "Demo mode" banner (NEXT_PUBLIC_DEMO_MODE=1). Nothing is stored: stopping
// the demo forgets everything. No real AI runs: joining a live lesson needs a
// real OpenAI key, and the demo says so instead of faking a teacher.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP_PORT = Number(process.env.DEMO_PORT ?? 3000);
const MOCK_PORT = 54399;
const MOCK = `http://127.0.0.1:${MOCK_PORT}`;

export const DEMO_ACCOUNT = {
  name: "Demo Learner",
  email: "demo@example.com",
  password: "DemoFrancais2026",
};

const children = [];
function stopAll(code = 0) {
  for (const child of children) child.kill();
  process.exit(code);
}
process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

function run(label, args, env) {
  const child = spawn(process.execPath, args, {
    cwd: ROOT,
    env: { ...process.env, ...env },
    stdio: ["ignore", "inherit", "inherit"],
  });
  child.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error(`\n${label} stopped (exit ${code}).`);
      stopAll(1);
    }
  });
  children.push(child);
  return child;
}

async function waitFor(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function post(path, body, headers = {}) {
  const response = await fetch(`${MOCK}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path} → ${response.status}`);
}

const bands = (band) => ({
  fluency: band,
  grammar: band,
  vocabulary: "at_level",
  coherence: band,
  interaction: band,
});

async function seed() {
  const { name, email, password } = DEMO_ACCOUNT;
  await post(
    "/auth/v1/signup",
    { email, password, data: { display_name: name } },
    { apikey: "sb_publishable_e2e_mock" },
  );
  await post("/__onboard", { email });
  await post("/__make-admin", { email });
  // SYNTHETIC finished practice sessions: speaking time, pace, pauses and ratings.
  await post("/__seed-progress", {
    email,
    sessions: [
      {
        days_ago: 20,
        student_ms: 70_000,
        teacher_ms: 110_000,
        wpm: 64,
        latency_ms: 3900,
        bands: bands("below_level"),
      },
      {
        days_ago: 13,
        student_ms: 110_000,
        teacher_ms: 120_000,
        wpm: 72,
        latency_ms: 3300,
        bands: bands("below_level"),
      },
      { days_ago: 6, student_ms: 150_000, teacher_ms: 115_000, wpm: 80, latency_ms: 2800 },
      {
        days_ago: 2,
        student_ms: 175_000,
        teacher_ms: 110_000,
        wpm: 86,
        latency_ms: 2400,
        bands: bands("at_level"),
      },
      { days_ago: 1, student_ms: 195_000, teacher_ms: 108_000, wpm: 90, latency_ms: 2200 },
      {
        days_ago: 0,
        student_ms: 210_000,
        teacher_ms: 105_000,
        wpm: 93,
        latency_ms: 2100,
        bands: bands("at_level"),
      },
    ],
  });
  // SYNTHETIC past mistakes, grouped by rule on the Mistakes page.
  await post("/__seed-mistakes", {
    email,
    mistakes: [
      {
        rule_key: "passe_compose.auxiliary_etre",
        category: "conjugation",
        days_ago: 12,
        original_text: "j’ai allé au marché",
        corrected_text: "je suis allé au marché",
        explanation: "Aller uses être in the passé composé.",
      },
      {
        rule_key: "passe_compose.auxiliary_etre",
        category: "conjugation",
        days_ago: 4,
        original_text: "elle a parti tôt",
        corrected_text: "elle est partie tôt",
        explanation: "Partir uses être; the participle agrees with elle.",
      },
      {
        rule_key: "negation.ne_pas",
        category: "syntax",
        days_ago: 6,
        original_text: "je sais pas",
        corrected_text: "je ne sais pas",
        explanation: "Written and formal French keeps ne.",
      },
      {
        rule_key: "negation.ne_pas",
        category: "syntax",
        days_ago: 1,
        original_text: "c’est pas grave",
        corrected_text: "ce n’est pas grave",
        explanation: "Keep ne in the exam.",
      },
      {
        rule_key: "articles.partitive",
        category: "grammar",
        days_ago: 8,
        original_text: "je ne mange pas du fromage",
        corrected_text: "je ne mange pas de fromage",
        explanation: "After a negation, du becomes de.",
      },
      {
        rule_key: "subjunctive.after_expressions",
        category: "conjugation",
        days_ago: 2,
        original_text: "il faut que tu viens",
        corrected_text: "il faut que tu viennes",
        explanation: "Il faut que takes the subjunctive.",
      },
    ],
  });
}

async function main() {
  // MediaPipe assets for the optional camera observations (downloads the model once).
  const vendor = spawnSync(process.execPath, ["scripts/vendor-mediapipe.mjs"], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (vendor.status !== 0) {
    console.warn("Camera observations unavailable: the MediaPipe assets could not be prepared.");
  }

  run(
    "Test stand-in",
    [join(ROOT, "node_modules/tsx/dist/cli.mjs"), "tests/e2e/mock-supabase.mjs"],
    {
      MOCK_SUPABASE_PORT: String(MOCK_PORT),
    },
  );
  await waitFor(`${MOCK}/health`, 30_000);
  await seed();

  run(
    "Next.js",
    [join(ROOT, "node_modules/next/dist/bin/next"), "dev", "--port", String(APP_PORT)],
    {
      NEXT_PUBLIC_DEMO_MODE: "1",
      NEXT_PUBLIC_SITE_URL: `http://localhost:${APP_PORT}`,
      NEXT_PUBLIC_SUPABASE_URL: MOCK,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_e2e_mock",
      // Test-only values understood by the stand-in; no real service is called.
      SUPABASE_SECRET_KEY: "sb_secret_e2e_mock",
      OPENAI_API_KEY: "sk-e2e-mock",
      OPENAI_BASE_URL: `${MOCK}/openai/v1`,
      AVATAR_PROVIDER: "none",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  );
  await waitFor(`http://localhost:${APP_PORT}/`, 180_000);

  console.log(`
  ┌──────────────────────────────────────────────────────────────┐
  │  DELF AI Examiner — local demo (simulated data)              │
  │                                                              │
  │  Open      http://localhost:${String(APP_PORT).padEnd(33)}│
  │  Email     ${DEMO_ACCOUNT.email.padEnd(50)}│
  │  Password  ${DEMO_ACCOUNT.password.padEnd(50)}│
  │                                                              │
  │  You can also create new accounts (no email is sent).        │
  │  Ctrl+C stops the demo; all demo data is forgotten.          │
  └──────────────────────────────────────────────────────────────┘
`);
}

main().catch((error) => {
  console.error(error);
  stopAll(1);
});
