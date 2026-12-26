// Draws the calculator's room with three.js: camera fitting, the plan view,
// dimension lines on the floor and the corner you can drag. Loaded only in the
// browser, together with three.js (see RoomStage.tsx).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { RoomType } from '../../lib/calculator';
import { Room, materials } from './room';

export interface StageState {
  roomType: RoomType;
  length: number;
  width: number;
  optionIds: string[];
  view: '3d' | 'plan';
  showDims: boolean;
  showHandle: boolean;
}

export interface StageElements {
  canvas: HTMLCanvasElement;
  dims: SVGSVGElement;
  handle: HTMLButtonElement;
}

interface StageCallbacks {
  /** The visitor dragged the corner or used the arrow keys on it. */
  onResize: (length: number, width: number) => void;
  /** Text under a dimension line, for example "3,00 m". */
  label: (metres: number) => string;
}

const V3 = THREE.Vector3;
const ISO = new V3(1, 0.84, 1.12).normalize();
const TOP = new V3(0.0001, 1, 0.0002).normalize();
const SVG = 'http://www.w3.org/2000/svg';
// The camera frames at least this much floor, so a small room does not fill the screen.
const VIEW_MIN: Record<RoomType, [number, number]> = { badkamer: [5, 3.4], wc: [3, 2] };
const LIMITS = { min: 0.5, max: 20 };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const eout = (k: number) => 1 - Math.pow(1 - k, 3);
const snap = (v: number) => Math.round(v * 10) / 10;

/** A small tween: runs fn(eased 0..1) for `ms`, or once at 1 when motion is reduced. */
function tween(ms: number, ease: (k: number) => number, fn: (k: number) => void, reduce: boolean) {
  if (reduce || ms <= 0) { fn(1); return () => {}; }
  const start = performance.now();
  let id = 0;
  const step = (now: number) => {
    const k = Math.min(1, (now - start) / ms);
    fn(ease(k));
    if (k < 1) id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}

/**
 * The small lookup texture that three.js shares between all its drawings on a page (DFG_LUT). It remembers
 * every renderer that has used it, and with that the canvas and the whole page around it.
 */
function sharedTexture(renderer: THREE.WebGLRenderer, drawn: THREE.Scene) {
  let found: THREE.Texture | undefined;
  drawn.traverse((item) => {
    if (found || !(item instanceof THREE.Mesh)) return;
    const { uniforms } = renderer.properties.get(item.material) as { uniforms?: Record<string, THREE.IUniform> };
    found = uniforms?.dfgLUT?.value;
  });
  return found;
}

export class RoomStage {
  private els: StageElements;
  private cb: StageCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  private sun: THREE.DirectionalLight;
  private catcher: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private catcherBase: number;
  private room: Room;
  private reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private st: StageState | null = null;
  private built = '';
  private w = 0;
  private h = 0;
  private dirty = true;
  private visible = true;
  private raf = 0;
  private last = performance.now();
  private camFrom = new THREE.Box3();
  private camTo = new THREE.Box3();
  private camK = 1;
  private viewK = 0;
  private stopCam = () => {};
  private stopView = () => {};
  private dragging = false;
  private lines: SVGGElement[];
  private io: IntersectionObserver;
  private shared: THREE.Texture | undefined;
  private gone = new AbortController();
  private sunOff = new V3(-2.4, 6.4, 4.6);

  constructor(els: StageElements, cb: StageCallbacks) {
    this.els = els;
    this.cb = cb;
    const renderer = new THREE.WebGLRenderer({ canvas: els.canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer = renderer;

    const pmrem = new THREE.PMREMGenerator(renderer), surroundings = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(surroundings, 0.04).texture;
    this.shared = sharedTexture(renderer, surroundings);
    pmrem.dispose();
    this.scene.environmentIntensity = 0.55;
    const hemi = new THREE.HemisphereLight(0xffffff, 0xc4b9a9, 1.15);
    const sun = new THREE.DirectionalLight(0xfff8ee, 1.95);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.015;
    sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 30 });
    this.sun = sun;
    this.scene.add(hemi, sun, sun.target);

    // The room casts its shadow onto the page itself.
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2, color: 0x3a2a1c }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = -0.141;
    catcher.receiveShadow = true;
    this.catcher = catcher;
    this.catcherBase = catcher.material.opacity;
    this.scene.add(catcher);

    this.room = new Room(materials({ mix: 1, cut: 0xd8cfc2, line: 0x231a12, lineOpacity: 0.5 }));
    this.scene.add(this.room.group);

    this.lines = [0, 1].map(() => {
      const g = document.createElementNS(SVG, 'g');
      g.append(document.createElementNS(SVG, 'path'), document.createElementNS(SVG, 'text'));
      els.dims.append(g);
      return g;
    });

    this.io = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) { this.dirty = true; this.loop(); }
    });
    this.io.observe(els.canvas);
    window.addEventListener('resize', this.onWindowResize);
    this.bindHandle();
  }

  update(next: StageState) {
    const prev = this.st;
    this.st = next;
    if (!prev) {
      this.room.setOpts(next.optionIds, true);
      this.camFrom = this.camTo = this.boxFor(next);
      this.viewK = next.view === 'plan' ? 1 : 0;
    } else {
      if (prev.optionIds.join() !== next.optionIds.join()) this.room.setOpts(next.optionIds);
      if (prev.roomType !== next.roomType) this.moveCamera(this.boxFor(next), 900, eio);
      else if (!this.dragging && (prev.length !== next.length || prev.width !== next.width)) {
        this.stopCam();
        this.camFrom = this.camTo = this.boxFor(next);
        this.camK = 1;
      }
      if (prev.view !== next.view) {
        this.stopView();
        const from = this.viewK, to = next.view === 'plan' ? 1 : 0;
        this.stopView = tween(1100, eio, (k) => { this.viewK = from + (to - from) * k; this.dirty = true; this.loop(); }, this.reduce);
      }
    }
    this.els.handle.hidden = !next.showHandle;
    this.dirty = true;
    this.loop();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.stopCam();
    this.stopView();
    this.io.disconnect();
    window.removeEventListener('resize', this.onWindowResize);
    this.gone.abort();
    this.room.clear();
    this.lines.forEach((g) => g.remove());
    // Lets go of this renderer. Another drawing that uses the texture puts it on the graphics card again by itself.
    this.shared?.dispose();
    this.renderer.dispose();
    // The visitor has left: give the graphics memory back now. While React only tries the component out (in
    // development it mounts twice), the canvas stays and is drawn on again.
    if (!this.els.canvas.isConnected) this.renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext();
  }

  private onWindowResize = () => { this.dirty = true; this.loop(); };

  private boxFor(st: StageState) {
    const [minL, minW] = VIEW_MIN[st.roomType];
    return new THREE.Box3(new V3(-0.1, -0.14, -0.1), new V3(Math.max(minL, st.length * 1.08), 2.4, Math.max(minW, st.width * 1.08)));
  }

  private moveCamera(to: THREE.Box3, ms: number, ease: (k: number) => number) {
    this.stopCam();
    this.camFrom = this.currentBox();
    this.camTo = to;
    this.camK = 0;
    this.stopCam = tween(ms, ease, (k) => { this.camK = k; this.dirty = true; this.loop(); }, this.reduce);
  }

  private currentBox() {
    return new THREE.Box3(this.camFrom.min.clone().lerp(this.camTo.min, this.camK), this.camFrom.max.clone().lerp(this.camTo.max, this.camK));
  }

  /* dragging the corner over the floor, or moving it with the arrow keys */
  private bindHandle() {
    const { handle, canvas } = this.els, { signal } = this.gone;
    const ray = new THREE.Raycaster(), floor = new THREE.Plane(new V3(0, 1, 0), 0), hit = new V3();
    handle.addEventListener('pointerdown', (event) => {
      this.dragging = true;
      handle.setPointerCapture(event.pointerId);
      handle.dataset.dragging = 'true';
      event.preventDefault();
    }, { signal });
    handle.addEventListener('pointermove', (event) => {
      if (!this.dragging || !this.st) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, -((event.clientY - r.top) / r.height) * 2 + 1), this.cam);
      if (!ray.ray.intersectPlane(floor, hit)) return;
      const max = this.camTo.max;
      this.resize(Math.min(hit.x, max.x), Math.min(hit.z, max.z));
    }, { signal });
    const end = () => {
      if (!this.dragging || !this.st) return;
      this.dragging = false;
      delete handle.dataset.dragging;
      this.moveCamera(this.boxFor(this.st), 600, eout);
    };
    handle.addEventListener('pointerup', end, { signal });
    handle.addEventListener('pointercancel', end, { signal });
    handle.addEventListener('keydown', (event) => {
      const d = ({ ArrowRight: [0.1, 0], ArrowLeft: [-0.1, 0], ArrowDown: [0, 0.1], ArrowUp: [0, -0.1] } as Record<string, number[]>)[event.key];
      if (!d || !this.st) return;
      event.preventDefault();
      this.resize(this.st.length + d[0], this.st.width + d[1]);
    }, { signal });
  }

  private resize(length: number, width: number) {
    const L = clamp(snap(length), LIMITS.min, LIMITS.max), W = clamp(snap(width), LIMITS.min, LIMITS.max);
    if (this.st && (L !== this.st.length || W !== this.st.width)) this.cb.onResize(L, W);
  }

  /* drawing */
  private loop = () => {
    if (this.raf || !this.visible) return;
    this.raf = requestAnimationFrame((now) => {
      this.raf = 0;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      const moving = this.room.tick(dt);
      if (moving) this.dirty = true;
      if (this.dirty) this.draw();
      if (moving) this.loop();
    });
  };

  private draw() {
    const st = this.st;
    if (!st) return;
    const { canvas } = this.els;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== this.w || h !== this.h) { this.renderer.setSize(w, h, false); this.w = w; this.h = h; }
    const key = `${st.roomType}|${st.length.toFixed(2)}|${st.width.toFixed(2)}`;
    if (key !== this.built) { this.room.build(st.length, st.width, st.roomType); this.built = key; }
    this.catcher.material.opacity = this.catcherBase * (1 - Math.min(1, this.viewK * 1.6));
    const dir = this.viewK > 0 ? ISO.clone().lerp(TOP, eio(this.viewK)).normalize() : ISO;
    const phone = w < 700;
    // The room fills most of the stage, so it reads as a space to look into rather than a model on a table.
    this.fit(this.currentBox(), phone ? [w * 0.04, h * 0.2, w * 0.93, h * 0.96] : [w * 0.05, h * 0.17, w * 0.96, h * 0.92], dir);
    const [hx, hy] = this.toScreen(new V3(st.length, 0.02, st.width));
    this.els.handle.style.transform = `translate(${hx}px,${hy}px)`;
    this.drawDims(st);
    this.renderer.render(this.scene, this.cam);
    this.dirty = false;
  }

  // Point the camera at a box along `dir` and fit it into a pixel region.
  private fit(box: THREE.Box3, region: number[], dir: THREE.Vector3) {
    const cam = this.cam, c = box.getCenter(new V3());
    cam.position.copy(c).addScaledVector(dir, 30);
    cam.up.set(0, 1, 0);
    if (Math.abs(dir.y) > 0.99) cam.up.set(0, 0, -1);
    cam.lookAt(c);
    cam.updateMatrixWorld();
    const inv = cam.matrixWorldInverse;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) {
      const p = new V3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
    }
    const rw = region[2] - region[0], rh = region[3] - region[1], sc = Math.min(rw / (x1 - x0), rh / (y1 - y0));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, px = (region[0] + region[2]) / 2, py = (region[1] + region[3]) / 2;
    cam.left = cx - px / sc; cam.right = cam.left + this.w / sc; cam.top = cy + py / sc; cam.bottom = cam.top - this.h / sc;
    cam.updateProjectionMatrix();
    this.sun.position.copy(c).add(this.sunOff);
    this.sun.target.position.copy(c);
  }

  private toScreen(p: THREE.Vector3): [number, number] {
    const q = p.clone().project(this.cam);
    return [((q.x + 1) / 2) * this.w, ((1 - q.y) / 2) * this.h];
  }

  private drawDims(st: StageState) {
    const off = 0.34, L = st.length, W = st.width;
    const seg = (a: THREE.Vector3, b: THREE.Vector3, n: THREE.Vector3, text: string, g: SVGGElement) => {
      const A = this.toScreen(a), B = this.toScreen(b), N = this.toScreen(a.clone().add(n));
      const nx = N[0] - A[0], ny = N[1] - A[1], tk = 7 / (Math.hypot(nx, ny) || 1);
      const tick = (P: number[]) => `M${P[0] - nx * tk} ${P[1] - ny * tk}L${P[0] + nx * tk} ${P[1] + ny * tk}`;
      (g.firstChild as SVGPathElement).setAttribute('d', `M${A[0]} ${A[1]}L${B[0]} ${B[1]}${tick(A)}${tick(B)}`);
      const t = g.lastChild as SVGTextElement;
      t.setAttribute('x', String((A[0] + B[0]) / 2 + nx * tk * 2.6));
      t.setAttribute('y', String((A[1] + B[1]) / 2 + ny * tk * 2.6 + 4));
      t.textContent = text;
    };
    seg(new V3(0, 0, W + off), new V3(L, 0, W + off), new V3(0, 0, 0.12), this.cb.label(L), this.lines[0]);
    seg(new V3(L + off, 0, 0), new V3(L + off, 0, W), new V3(0.12, 0, 0), this.cb.label(W), this.lines[1]);
  }
}
