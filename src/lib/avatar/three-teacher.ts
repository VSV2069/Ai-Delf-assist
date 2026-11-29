import {
  AmbientLight,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";

import {
  blinkClosure,
  idleHeadPose,
  mouthTarget,
  nextBlinkDelay,
  rmsLevel,
  smoothMouth,
} from "./animation";

/**
 * Built-in animated teacher, drawn in the browser with Three.js (no external
 * service, no key). An original, deliberately stylised character — it must
 * never be mistaken for a real person or a video avatar. The mouth follows
 * the loudness of the teacher's voice stream (Web Audio analyser, nothing is
 * recorded). Materials need literal colours; they are kept in one palette.
 */
const PALETTE = {
  skin: 0xe9b998,
  skinShade: 0xd9a585,
  hair: 0x3a2620,
  eyeWhite: 0xf7f4ef,
  iris: 0x3b2f5c,
  mouth: 0x6e2a33,
  lips: 0xc06a6f,
  top: 0x1f2a4d,
  scarf: 0x6d5ae6,
  earring: 0xe0b44c,
} as const;

export interface ThreeTeacherOptions {
  reducedMotion: boolean;
  /** Called about 10×/s with the mouth openness (0–1), e.g. for a data attribute. */
  onMouth?: (openness: number) => void;
}

function standard(color: number, roughness = 0.65): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(color), roughness, metalness: 0 });
}

export class ThreeTeacher {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.1, 50);
  private readonly head = new Group();
  private readonly eyes: Group[] = [];
  private readonly mouth: Mesh;
  private readonly lips: Mesh;
  private readonly resizeObserver: ResizeObserver;
  private frame = 0;
  private last = 0;
  private lastReport = 0;
  private openness = 0;
  private nextBlinkAt = 0;
  private blinkStart = -1;
  private listening = false;
  private audio: {
    context: AudioContext;
    analyser: AnalyserNode;
    samples: Uint8Array<ArrayBuffer>;
  } | null = null;

  private constructor(
    private readonly container: HTMLElement,
    private readonly options: ThreeTeacherOptions,
  ) {
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio || 1));
    this.renderer.domElement.setAttribute("aria-hidden", "true");
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    container.append(this.renderer.domElement);

    this.camera.position.set(0, 0.15, 6.2);
    this.camera.lookAt(0, -0.05, 0);
    this.scene.add(new HemisphereLight(0xffffff, 0x8f86b8, 1.1));
    this.scene.add(new AmbientLight(0xffffff, 0.25));
    const key = new DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 3, 4);
    this.scene.add(key);
    const rim = new DirectionalLight(0xb9adff, 0.9);
    rim.position.set(-3, 1.5, -2);
    this.scene.add(rim);

    // Shoulders, neck and scarf.
    const body = new Mesh(new SphereGeometry(1.6, 48, 32), standard(PALETTE.top, 0.8));
    body.scale.set(1.15, 0.62, 0.7);
    body.position.set(0, -2.15, -0.2);
    const neck = new Mesh(new CylinderGeometry(0.32, 0.38, 0.9, 32), standard(PALETTE.skinShade));
    neck.position.set(0, -1.25, -0.1);
    const scarf = new Mesh(new TorusGeometry(0.48, 0.16, 20, 48), standard(PALETTE.scarf, 0.55));
    scarf.rotation.x = Math.PI / 2.2;
    scarf.position.set(0, -1.52, 0);
    this.scene.add(body, neck, scarf);

    // Head.
    const face = new Mesh(new SphereGeometry(1, 64, 48), standard(PALETTE.skin, 0.6));
    face.scale.set(0.88, 1.06, 0.9);
    // Hair: a cap on top (tilted back so the forehead shows), a bob behind and
    // around the face, and a soft side-swept fringe.
    const hairTop = new Mesh(
      new SphereGeometry(1.0, 64, 48, 0, Math.PI * 2, 0, Math.PI * 0.42),
      standard(PALETTE.hair, 0.75),
    );
    hairTop.scale.set(0.95, 1.12, 0.98);
    hairTop.position.set(0, 0.04, -0.04);
    hairTop.rotation.x = -0.42;
    const bob = new Mesh(new SphereGeometry(1.02, 48, 32), standard(PALETTE.hair, 0.75));
    bob.scale.set(1.05, 1.0, 0.85);
    bob.position.set(0, -0.08, -0.25);
    const fringe = new Mesh(new CapsuleGeometry(0.11, 0.62, 8, 24), standard(PALETTE.hair, 0.75));
    fringe.rotation.set(0.35, 0, Math.PI / 2 + 0.32);
    fringe.position.set(-0.22, 0.66, 0.66);
    const nose = new Mesh(new SphereGeometry(0.11, 24, 16), standard(PALETTE.skinShade));
    nose.position.set(0, -0.05, 0.9);
    this.head.add(bob, hairTop, face, fringe, nose);
    for (const side of [-1, 1]) {
      const cheek = new Mesh(
        new CircleGeometry(0.12, 32),
        new MeshStandardMaterial({
          color: new Color(PALETTE.lips),
          transparent: true,
          opacity: 0.28,
        }),
      );
      cheek.position.set(side * 0.47, -0.2, 0.78);
      cheek.rotation.y = side * 0.5;
      this.head.add(cheek);
    }

    for (const side of [-1, 1]) {
      const eye = new Group();
      const white = new Mesh(new SphereGeometry(0.14, 24, 16), standard(PALETTE.eyeWhite, 0.3));
      white.scale.set(1.15, 0.9, 0.6);
      const iris = new Mesh(new SphereGeometry(0.085, 24, 16), standard(PALETTE.iris, 0.25));
      iris.position.z = 0.06;
      const shine = new Mesh(new SphereGeometry(0.022, 12, 8), standard(0xffffff, 0.1));
      shine.position.set(0.03, 0.035, 0.13);
      eye.add(white, iris, shine);
      eye.position.set(side * 0.32, 0.14, 0.8);
      this.eyes.push(eye);
      const brow = new Mesh(new CapsuleGeometry(0.03, 0.22, 6, 12), standard(PALETTE.hair, 0.7));
      brow.rotation.z = Math.PI / 2 + side * 0.12;
      brow.position.set(side * 0.33, 0.36, 0.8);
      const earring = new Mesh(new SphereGeometry(0.055, 16, 12), standard(PALETTE.earring, 0.3));
      earring.position.set(side * 0.86, -0.32, 0.05);
      this.head.add(eye, brow, earring);
    }

    this.mouth = new Mesh(new CircleGeometry(0.12, 40), standard(PALETTE.mouth, 0.9));
    this.mouth.position.set(0, -0.42, 0.84);
    this.lips = new Mesh(new TorusGeometry(0.12, 0.03, 12, 40), standard(PALETTE.lips, 0.45));
    this.lips.position.copy(this.mouth.position);
    this.head.add(this.mouth, this.lips);
    this.head.position.set(0, 0.25, 0);
    this.scene.add(this.head);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  /** Throws when WebGL is unavailable (the caller falls back to the illustration). */
  static create(container: HTMLElement, options: ThreeTeacherOptions): ThreeTeacher {
    const teacher = new ThreeTeacher(container, options);
    teacher.start();
    return teacher;
  }

  /** The teacher's voice stream (null when disconnected). Only its loudness is read. */
  setStream(stream: MediaStream | null): void {
    void this.audio?.context.close();
    this.audio = null;
    if (!stream || stream.getAudioTracks().length === 0 || !globalThis.AudioContext) return;
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    // Not connected to the speakers: the <audio> element plays the voice.
    context.createMediaStreamSource(stream).connect(analyser);
    void context.resume().catch(() => {});
    this.audio = { context, analyser, samples: new Uint8Array(new ArrayBuffer(analyser.fftSize)) };
  }

  /** Slight attentive tilt while the learner speaks. */
  setListening(listening: boolean): void {
    this.listening = listening;
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    void this.audio?.context.close();
    this.audio = null;
    this.scene.traverse((object: Object3D) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        const materials: Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const material of materials) material.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private start(): void {
    this.last = performance.now();
    this.nextBlinkAt = this.last + nextBlinkDelay();
    const tick = (now: number) => {
      this.frame = requestAnimationFrame(tick);
      this.update(now);
      this.renderer.render(this.scene, this.camera);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private update(now: number): void {
    const dt = Math.min(100, now - this.last);
    this.last = now;

    let level = 0;
    if (this.audio) {
      this.audio.analyser.getByteTimeDomainData(this.audio.samples);
      level = rmsLevel(this.audio.samples);
    }
    this.openness = smoothMouth(this.openness, mouthTarget(level), dt);
    this.mouth.scale.set(1.35 - this.openness * 0.3, 0.1 + this.openness * 0.6, 1);
    this.lips.scale.set(1.35 - this.openness * 0.25, 0.3 + this.openness * 0.5, 1);

    if (this.blinkStart < 0 && now >= this.nextBlinkAt) this.blinkStart = now;
    const closure = this.blinkStart >= 0 ? blinkClosure(now - this.blinkStart) : 0;
    if (this.blinkStart >= 0 && now - this.blinkStart > 160) {
      this.blinkStart = -1;
      this.nextBlinkAt = now + nextBlinkDelay();
    }
    for (const eye of this.eyes) eye.scale.y = 1 - closure * 0.9;

    const pose = idleHeadPose(now, this.options.reducedMotion);
    const nod = this.options.reducedMotion ? 0 : this.openness * 0.04;
    this.head.rotation.set(pose.pitch - nod, pose.yaw, pose.roll + (this.listening ? 0.07 : 0));

    if (now - this.lastReport > 100) {
      this.lastReport = now;
      this.options.onMouth?.(this.openness);
    }
  }

  private resize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }
}
