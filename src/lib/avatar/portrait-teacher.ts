import { rmsLevel } from "./animation";
import { lowShare, PortraitMotion } from "./portrait-motion";
import { rigGeometry, type PortraitPose, type PortraitRig } from "./portrait-rig";

/**
 * Photorealistic teacher: one AI-generated portrait (a fictional person),
 * animated in the browser by a single WebGL fragment shader that warps the
 * photo around its landmarks — the jaw drops and the mouth's interior (teeth,
 * tongue) appears with the voice, eyelids blink, brows lift on emphasis, a
 * slight smile, and gentle head motion. No video, no server, no camera; only
 * the loudness and coarse spectrum of the teacher's voice are read.
 */
export interface PortraitTeacherOptions {
  reducedMotion: boolean;
  /** Called about 10×/s with the jaw opening (0–1), e.g. for a data attribute. */
  onMouth?: (openness: number) => void;
}

const VERTEX = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

// Inverse warp: for each output pixel, find where to read the photo.
const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uImage;
uniform float uPx;
uniform vec2 uMouthCenter;
uniform float uMouthHalf, uLipCurve, uMaxDrop, uChinY, uNoseY, uJawHalf, uFaceH;
uniform vec2 uPivot;
uniform vec4 uEyeL, uEyeR;
uniform vec2 uBrowL, uBrowR;
uniform float uOpen, uRound, uBlink, uBrow, uSmile, uRoll, uNod, uSway;

float lipY(float x) { float dx = x - uMouthCenter.x; return uMouthCenter.y + uLipCurve * dx * dx; }

float profile(float x) {
  float hw = uMouthHalf * (1.0 - 0.22 * uRound);
  float t = abs(x - uMouthCenter.x) / hw;
  return t >= 1.0 ? 0.0 : pow(1.0 - t * t, 0.55);
}

vec2 blinkEye(vec2 q, vec4 eye) {
  float ex = (q.x - eye.x) / (eye.y * 1.08);
  if (abs(ex) >= 1.0) return q;
  float arc = sqrt(1.0 - ex * ex);
  float cornerY = (eye.z + eye.w) * 0.5;
  float upper = mix(cornerY, eye.z, arc);
  float lower = mix(cornerY, eye.w, arc);
  float gap = max(eye.w - eye.z, uPx * 3.0);
  float top = upper - gap * 1.15;
  float edge = upper + uBlink * (lower - upper) * 0.97;
  if (q.y >= top && q.y <= edge && edge > upper + uPx * 0.5) {
    q.y = top + (q.y - top) * (upper - top) / (edge - top);
  }
  return q;
}

vec2 browLift(vec2 q, vec2 brow) {
  vec2 d = (q - brow) / vec2(uFaceH * 0.2, uFaceH * 0.11);
  return q + vec2(0.0, uBrow * uFaceH * 0.016 * exp(-dot(d, d)));
}

vec2 smileCorner(vec2 q, vec2 corner, float side) {
  vec2 d = (q - corner) / (uMouthHalf * 0.55);
  float g = exp(-dot(d, d));
  return q - vec2(side * 0.10, -0.08) * uMouthHalf * uSmile * g;
}

void main() {
  vec2 q = vUv;

  // Head: nod, sway and roll around the neck; the shoulders stay put.
  float head = 1.0 - smoothstep(uPivot.y - uFaceH * 0.05, uPivot.y + uFaceH * 0.25, q.y);
  q -= vec2(uSway, uNod) * head;
  float a = -uRoll * head;
  vec2 d0 = q - uPivot;
  q = uPivot + vec2(cos(a) * d0.x - sin(a) * d0.y, sin(a) * d0.x + cos(a) * d0.y);

  // Brows and eyelids.
  q = browLift(q, uBrowL);
  q = browLift(q, uBrowR);
  q = blinkEye(q, uEyeL);
  q = blinkEye(q, uEyeR);

  // Smile (corners up and out), rounding (narrower lips).
  vec2 cornerL = vec2(uMouthCenter.x - uMouthHalf, lipY(uMouthCenter.x - uMouthHalf));
  vec2 cornerR = vec2(uMouthCenter.x + uMouthHalf, lipY(uMouthCenter.x + uMouthHalf));
  q = smileCorner(q, cornerL, -1.0);
  q = smileCorner(q, cornerR, 1.0);
  vec2 dm = (q - uMouthCenter) / vec2(uMouthHalf * 1.5, uMouthHalf * 0.9);
  q.x = uMouthCenter.x + (q.x - uMouthCenter.x) * (1.0 + 0.3 * uRound * uOpen * exp(-dot(dm, dm)));

  // Jaw: the lower lip and chin drop; the opening shows the mouth's interior.
  float lip = lipY(q.x);
  float drop = uOpen * uMaxDrop;
  float prof = profile(q.x);
  float dx = abs(q.x - uMouthCenter.x);
  float jaw = 1.0 - smoothstep(uMouthHalf * 0.9, uJawHalf, dx);
  float lipToChin = max(uChinY - lip, uPx * 4.0);
  float lift = drop * 0.16 * prof;
  float openTop = lip - lift;
  float openBottom = lip + drop * prof;
  bool inside = false;
  if (q.y >= lip) {
    float t = smoothstep(lip, lip + lipToChin * 0.6, q.y);
    float d = drop * mix(prof, jaw, t);
    d *= 1.0 - smoothstep(uChinY, uChinY + lipToChin * 1.3, q.y);
    float src = q.y - d;
    if (src < lip && prof > 0.0) inside = true; else q.y = src;
  } else {
    float u = smoothstep(uNoseY + (lip - uNoseY) * 0.35, lip, q.y);
    float src = q.y + lift * u;
    if (src > lip && prof > 0.0) inside = true; else q.y = src;
  }

  vec3 color = texture2D(uImage, clamp(q, 0.0, 1.0)).rgb;
  if (inside) {
    float h = max(openBottom - openTop, uPx);
    float s = clamp((vUv.y - openTop) / h, 0.0, 1.0);
    float edgeX = 1.0 - smoothstep(0.55, 1.0, dx / (uMouthHalf * (1.0 - 0.22 * uRound)));
    vec3 cavity = mix(vec3(0.20, 0.06, 0.07), vec3(0.07, 0.02, 0.03), smoothstep(0.0, 0.6, s));
    vec3 tongue = vec3(0.42, 0.16, 0.18);
    cavity = mix(cavity, tongue, smoothstep(0.62, 1.0, s) * smoothstep(0.25, 0.6, uOpen));
    float teethTop = (1.0 - smoothstep(0.18, 0.32, s)) * smoothstep(0.15, 0.4, edgeX);
    vec3 teeth = vec3(0.86, 0.83, 0.79) * (0.78 + 0.22 * edgeX);
    cavity = mix(cavity, teeth, teethTop * smoothstep(0.08, 0.3, uOpen));
    float teethBottom = smoothstep(0.86, 0.97, s) * smoothstep(0.55, 0.9, uOpen) * edgeX;
    cavity = mix(cavity, teeth * 0.85, teethBottom * 0.7);
    cavity *= 0.55 + 0.45 * edgeX;
    // Soft lip edges (about one pixel).
    float soft = smoothstep(0.0, uPx * 1.5, vUv.y - openTop) * smoothstep(0.0, uPx * 1.5, openBottom - vUv.y);
    color = mix(color, cavity, soft);
  }
  gl_FragColor = vec4(color, 1.0);
}`;

type Uniforms = Record<string, WebGLUniformLocation | null>;

export class PortraitTeacher {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGLRenderingContext;
  private readonly program: WebGLProgram;
  private readonly uniforms: Uniforms;
  private readonly motion = new PortraitMotion();
  private readonly resizeObserver: ResizeObserver;
  private frame = 0;
  private last = 0;
  private lastReport = 0;
  private listening = false;
  private audio: {
    context: AudioContext;
    analyser: AnalyserNode;
    samples: Uint8Array<ArrayBuffer>;
    spectrum: Uint8Array<ArrayBuffer>;
  } | null = null;

  private constructor(
    private readonly container: HTMLElement,
    private readonly rig: PortraitRig,
    image: HTMLImageElement,
    private readonly options: PortraitTeacherOptions,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    Object.assign(this.canvas.style, { display: "block", width: "100%", height: "100%" });
    const gl = this.canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) throw new Error("WebGL is unavailable");
    this.gl = gl;
    this.program = link(gl, VERTEX, FRAGMENT);
    gl.useProgram(this.program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(this.program, "aPosition");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    const powerOfTwo = (n: number) => (n & (n - 1)) === 0;
    if (powerOfTwo(image.naturalWidth) && powerOfTwo(image.naturalHeight)) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const names = [
      "uImage",
      "uPx",
      "uMouthCenter",
      "uMouthHalf",
      "uLipCurve",
      "uMaxDrop",
      "uChinY",
      "uNoseY",
      "uJawHalf",
      "uFaceH",
      "uPivot",
      "uEyeL",
      "uEyeR",
      "uBrowL",
      "uBrowR",
      "uOpen",
      "uRound",
      "uBlink",
      "uBrow",
      "uSmile",
      "uRoll",
      "uNod",
      "uSway",
    ];
    this.uniforms = Object.fromEntries(
      names.map((name) => [name, gl.getUniformLocation(this.program, name)]),
    );
    this.setRigUniforms();

    container.append(this.canvas);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  /**
   * Loads the portrait and starts rendering. Rejects when WebGL or the image
   * is unavailable (the caller falls back to the 3D teacher).
   */
  static async create(
    container: HTMLElement,
    rig: PortraitRig,
    options: PortraitTeacherOptions,
  ): Promise<PortraitTeacher> {
    const image = await loadImage(rig.image);
    const teacher = new PortraitTeacher(container, rig, image, options);
    teacher.start();
    return teacher;
  }

  /** The teacher's voice stream (null when disconnected). Only loudness and spectrum are read. */
  setStream(stream: MediaStream | null): void {
    void this.audio?.context.close();
    this.audio = null;
    if (!stream || stream.getAudioTracks().length === 0 || !globalThis.AudioContext) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.5;
    // Not connected to the speakers: the <audio> element plays the voice.
    context.createMediaStreamSource(stream).connect(analyser);
    void context.resume().catch(() => {});
    this.audio = {
      context,
      analyser,
      samples: new Uint8Array(new ArrayBuffer(analyser.fftSize)),
      spectrum: new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount)),
    };
  }

  setListening(listening: boolean): void {
    this.listening = listening;
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    void this.audio?.context.close();
    this.audio = null;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }

  private start(): void {
    this.last = performance.now();
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      this.update(now);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private update(now: number): void {
    const dt = Math.min(100, now - this.last);
    this.last = now;
    let level = 0;
    let share = 0.5;
    if (this.audio) {
      this.audio.analyser.getByteTimeDomainData(this.audio.samples);
      this.audio.analyser.getByteFrequencyData(this.audio.spectrum);
      level = rmsLevel(this.audio.samples);
      share = lowShare(this.audio.spectrum, this.audio.context.sampleRate);
    }
    const pose = this.motion.step({
      dtMs: dt,
      nowMs: now,
      voice: { level, lowShare: share },
      listening: this.listening,
      reducedMotion: this.options.reducedMotion,
      random: Math.random,
    });
    this.draw(pose);
    if (now - this.lastReport > 100) {
      this.lastReport = now;
      this.options.onMouth?.(pose.open);
    }
  }

  private draw(pose: PortraitPose): void {
    const { gl, uniforms: u } = this;
    gl.uniform1f(u.uOpen!, pose.open);
    gl.uniform1f(u.uRound!, pose.round);
    gl.uniform1f(u.uBlink!, pose.blink);
    gl.uniform1f(u.uBrow!, pose.brow);
    gl.uniform1f(u.uSmile!, pose.smile);
    gl.uniform1f(u.uRoll!, pose.roll);
    gl.uniform1f(u.uNod!, pose.nod);
    gl.uniform1f(u.uSway!, pose.sway);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private setRigUniforms(): void {
    const { gl, uniforms: u } = this;
    const g = rigGeometry(this.rig);
    gl.uniform1i(u.uImage!, 0);
    gl.uniform1f(u.uPx!, 1 / this.rig.size);
    gl.uniform2f(u.uMouthCenter!, g.mouthCenter[0], g.mouthCenter[1]);
    gl.uniform1f(u.uMouthHalf!, g.mouthHalfWidth);
    gl.uniform1f(u.uLipCurve!, g.lipCurve);
    gl.uniform1f(u.uMaxDrop!, g.maxJawDrop);
    gl.uniform1f(u.uChinY!, g.chinY);
    gl.uniform1f(u.uNoseY!, g.noseBaseY);
    gl.uniform1f(u.uJawHalf!, g.jawHalfWidth);
    gl.uniform1f(u.uFaceH!, g.faceHeight);
    gl.uniform2f(u.uPivot!, g.neckPivot[0], g.neckPivot[1]);
    const [left, right] = g.eyes;
    gl.uniform4f(u.uEyeL!, left!.cx, left!.halfWidth, left!.upper, left!.lower);
    gl.uniform4f(u.uEyeR!, right!.cx, right!.halfWidth, right!.upper, right!.lower);
    gl.uniform2f(u.uBrowL!, g.brows[0]![0], g.brows[0]![1]);
    gl.uniform2f(u.uBrowR!, g.brows[1]![0], g.brows[1]![1]);
  }

  private resize(): void {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const size = Math.max(1, Math.round(this.container.clientWidth * ratio));
    const target = Math.min(size, this.rig.size);
    this.canvas.width = target;
    this.canvas.height = target;
    this.gl.viewport(0, 0, target, target);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("portrait unavailable"));
    image.src = src;
  });
}

function link(gl: WebGLRenderingContext, vertex: string, fragment: string): WebGLProgram {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`shader: ${gl.getShaderInfoLog(shader) ?? "compile error"}`);
    }
    return shader;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`program: ${gl.getProgramInfoLog(program) ?? "link error"}`);
  }
  return program;
}
