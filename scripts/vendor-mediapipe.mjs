#!/usr/bin/env node
/**
 * Vendors the on-device camera-analysis assets into public/vendor/mediapipe/
 * (git-ignored), so the browser loads them from our origin — never from a
 * third-party CDN at runtime:
 *   - the Wasm runtime of @mediapipe/tasks-vision (copied from node_modules,
 *     same version as the JS bundle);
 *   - the Face Landmarker model (Apache-2.0), downloaded once and verified
 *     against a pinned SHA-256.
 * Without network access the model is skipped with a warning; the classroom
 * then says camera observations are unavailable instead of faking them.
 */
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "vendor", "mediapipe");
// The package's "exports" map hides package.json, so resolve the directory directly.
const pkgDir = join(root, "node_modules", "@mediapipe", "tasks-vision");
const { version } = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8"));

const MODEL = {
  file: "face_landmarker.task",
  url: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  sha256: "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
};
// Both builds: classic workers load the first pair, module workers the second.
const WASM = [
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "vision_wasm_module_internal.js",
  "vision_wasm_module_internal.wasm",
];

const exists = (path) =>
  stat(path).then(
    () => true,
    () => false,
  );
const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

await mkdir(join(out, "wasm"), { recursive: true });

// Wasm: re-copy whenever the package version changes.
const stamp = join(out, "wasm", "VERSION");
const current = (await exists(stamp)) ? (await readFile(stamp, "utf8")).trim() : null;
if (current !== version) {
  for (const file of WASM) await copyFile(join(pkgDir, "wasm", file), join(out, "wasm", file));
  await writeFile(stamp, `${version}\n`);
  console.log(`[mediapipe] wasm ${version} vendored`);
}

// Model: keep a verified copy; download it once if missing.
const modelPath = join(out, MODEL.file);
if ((await exists(modelPath)) && sha256(await readFile(modelPath)) === MODEL.sha256) {
  process.exit(0);
}
try {
  const response = await fetch(MODEL.url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (sha256(buffer) !== MODEL.sha256) throw new Error("checksum mismatch");
  await writeFile(modelPath, buffer);
  console.log("[mediapipe] face landmarker model downloaded and verified");
} catch (error) {
  await rm(modelPath, { force: true });
  console.warn(
    `[mediapipe] model not available (${error instanceof Error ? error.message : error}); camera observations will show as unavailable.`,
  );
}
