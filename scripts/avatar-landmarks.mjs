#!/usr/bin/env node
/**
 * Development tool (run once per portrait; nothing here ships to the browser):
 *   npm run avatar:vendor            # prepares MediaPipe in .cache/mediapipe
 *   npm run avatar:landmarks -- <portrait.png|jpg|webp> [name]
 *
 * Centres and crops the portrait to a square around the face, encodes it as
 * WebP into public/avatar/<name>.webp, finds the face landmarks with
 * MediaPipe's Face Landmarker (in headless Chromium, on this machine) and
 * writes the rig the browser animates (public/avatar/<name>.json).
 * The portrait must be of a fictional, AI-generated person — never a real one.
 */
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [input, name = "camille"] = process.argv.slice(2);
if (!input) {
  console.error("usage: npm run avatar:landmarks -- <portrait image> [name]");
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error("name: lowercase letters, digits, dashes");

const SIZE = 1024;
const TYPES = {
  ".html": "text/html",
  ".mjs": "text/javascript",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

const portrait = await readFile(input);
const files = {
  "/vision_bundle.mjs": join(root, "node_modules/@mediapipe/tasks-vision/vision_bundle.mjs"),
  "/face_landmarker.task": join(root, ".cache/mediapipe/face_landmarker.task"),
};
const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  try {
    let body;
    let type = TYPES[extname(url.pathname)] ?? "application/octet-stream";
    if (url.pathname === "/") {
      body = "<!doctype html><meta charset=utf-8><title>landmarks</title>";
      type = "text/html";
    } else if (url.pathname === "/portrait") {
      body = portrait;
      type = TYPES[extname(input).toLowerCase()] ?? "image/png";
    } else if (url.pathname.startsWith("/wasm/")) {
      body = await readFile(join(root, ".cache/mediapipe", url.pathname));
    } else if (files[url.pathname]) {
      body = await readFile(files[url.pathname]);
    } else {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { "content-type": type }).end(body);
  } catch {
    response.writeHead(500).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") console.error("[page]", message.text());
  });
  await page.goto(base);
  const result = await page.evaluate(
    async ({ size }) => {
      const { FaceLandmarker, FilesetResolver } = await import("/vision_bundle.mjs");
      const fileset = await FilesetResolver.forVisionTasks("/wasm");
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/face_landmarker.task" },
        runningMode: "IMAGE",
        numFaces: 1,
      });
      const load = (src) =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = reject;
          image.src = src;
        });
      const detect = (source) => landmarker.detect(source).faceLandmarks?.[0] ?? null;

      // 1) Find the face on the original to centre the crop.
      const original = await load("/portrait");
      const first = detect(original);
      if (!first) return { error: "no face found in the portrait" };
      const xs = first.map((point) => point.x * original.naturalWidth);
      const ys = first.map((point) => point.y * original.naturalHeight);
      const faceTop = Math.min(...ys);
      const faceBottom = Math.max(...ys);
      const faceHeight = faceBottom - faceTop;
      const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
      // Head and shoulders: the face takes ~42 % of the square, a little above centre.
      const side = Math.min(
        original.naturalWidth,
        original.naturalHeight,
        Math.round(faceHeight / 0.42),
      );
      const left = Math.max(0, Math.min(original.naturalWidth - side, centerX - side / 2));
      const top = Math.max(
        0,
        Math.min(original.naturalHeight - side, faceTop + faceHeight * 0.55 - side * 0.48),
      );

      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(original, left, top, side, side, 0, 0, size, size);
      const webp = canvas.toDataURL("image/webp", 0.9);

      // 2) Landmarks on the final square image (what the browser animates).
      const cropped = await load(webp);
      const points = detect(cropped);
      if (!points) return { error: "no face found after cropping" };
      return { webp, points: points.map((point) => [point.x, point.y, point.z]) };
    },
    { size: SIZE },
  );
  if (result.error) throw new Error(result.error);

  const p = (index) => {
    const [x, y] = result.points[index];
    return [Number(x.toFixed(5)), Number(y.toFixed(5))];
  };
  // MediaPipe Face Mesh indices ("left" = image left).
  const rig = {
    version: 1,
    name,
    image: `/avatar/${name}.webp`,
    size: SIZE,
    mouth: {
      left: p(61),
      right: p(291),
      innerLeft: p(78),
      innerRight: p(308),
      upperInner: p(13),
      lowerInner: p(14),
      upperOuter: p(0),
      lowerOuter: p(17),
    },
    noseBase: p(2),
    chin: p(152),
    jaw: { left: p(172), right: p(397) },
    cheeks: { left: p(234), right: p(454) },
    eyes: {
      left: { outer: p(33), inner: p(133), upper: p(159), lower: p(145) },
      right: { outer: p(263), inner: p(362), upper: p(386), lower: p(374) },
    },
    brows: { left: p(105), right: p(334) },
    forehead: p(10),
  };

  const bytes = Buffer.from(result.webp.split(",")[1], "base64");
  await mkdir(join(root, "public/avatar"), { recursive: true });
  await writeFile(join(root, "public/avatar", `${name}.webp`), bytes);
  await writeFile(join(root, "public/avatar", `${name}.json`), `${JSON.stringify(rig, null, 2)}\n`);
  console.log(
    `[avatar] public/avatar/${name}.webp (${Math.round(bytes.length / 1024)} KB) and public/avatar/${name}.json written`,
  );
} finally {
  await browser.close();
  server.close();
}
