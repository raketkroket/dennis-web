// The calculator's bathroom, cut open. Built in stages (0..1 sloopwerk, 1..2 leidingwerk, 2..3 tegelwerk,
// 3..4 sanitair, 4..5 afwerking), and every calculator option is a real part of it.
// Sizes are metres. The back wall is at z = 0, the left wall at x = 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const eo = (k: number) => 1 - Math.pow(1 - k, 3);
const eio = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k: number) => { const c = 1.4; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// [model white, material colour, model roughness, material roughness, material metalness]
const SPEC: Record<string, [number, number, number, number, number]> = {
  plaster: [0xf1f1ee, 0xd2d1cc, 0.97, 0.97, 0], screed: [0xebebe8, 0xc6c4bf, 0.97, 0.97, 0],
  paint: [0xf5f5f2, 0xf0eee9, 0.95, 0.9, 0], sage: [0xf5f5f2, 0xbfc6bb, 0.95, 0.9, 0],
  oldTile: [0xe8e8e4, 0xcdc8ba, 0.7, 0.45, 0], oldFix: [0xefefeb, 0xe6e3da, 0.7, 0.4, 0],
  tileF: [0xf2f2ef, 0xa9a399, 0.9, 0.42, 0], tileW: [0xf6f6f3, 0xdcd7ce, 0.9, 0.28, 0],
  ceramic: [0xfafaf8, 0xf7f7f5, 0.8, 0.16, 0], rim: [0xe9e9e5, 0xdedfdc, 0.8, 0.35, 0],
  oak: [0xefeee9, 0x9c8264, 0.9, 0.68, 0], stone: [0xf2f2ef, 0xe2dfd9, 0.9, 0.42, 0],
  copper: [0xededea, 0x9f765c, 0.9, 0.32, 1], pvc: [0xe7e7e3, 0x9aa0a4, 0.9, 0.6, 0],
  black: [0xe3e3df, 0x1f2123, 0.9, 0.34, 0.55], mirror: [0xefefeb, 0xcfd6d6, 0.8, 0.04, 1],
  niche: [0xe6e6e2, 0xbcb6ac, 0.9, 0.5, 0], plate: [0xf3f3f0, 0xeeeeea, 0.9, 0.4, 0],
};

export type Materials = Record<string, any> & { mix: (t: number) => void; paintK?: number };

export function materials({ mix = 1, cut = 0x17191b, line = 0x17191b, lineOpacity = 0.5 } = {}): Materials {
  const M: any = {};
  for (const k in SPEC) M[k] = new THREE.MeshStandardMaterial();
  M.wallPaint = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  M.cut = new THREE.MeshStandardMaterial({ color: cut, roughness: 1 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: 0xdfe9e7, roughness: 0.05, transparent: true, opacity: 0, depthWrite: false });
  M.led = new THREE.MeshBasicMaterial({ color: 0x000000 });
  M.beam = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  M.line = new THREE.LineBasicMaterial({ color: line, transparent: true, opacity: lineOpacity });
  M.soft = new THREE.LineBasicMaterial({ color: line, transparent: true, opacity: lineOpacity * 0.42 });
  const A = new THREE.Color(), B = new THREE.Color();
  M.mix = (t) => {
    M.t = t;
    for (const k in SPEC) {
      const [a, b, ra, rb, mb] = SPEC[k];
      M[k].color.copy(A.set(a)).lerp(B.set(b), t);
      M[k].roughness = ra + (rb - ra) * t; M[k].metalness = mb * t;
    }
    M.wallPaint.color.copy(M.paint.color).lerp(M.sage.color, M.paintK || 0);
  };
  M.mix(mix);
  return M;
}

const HUNG = ['inbouwreservoir', 'geberit_duofix', 'hangtoilet_systeem', 'toiletframe_ombouwen'];

type Part = { w: THREE.Group; mode: 'y' | 'u' | 'draw'; inner: THREE.Group; draw?: (e: number) => void };
type Anchor = THREE.Vector3 | null;

export class Room {
  M: Materials;
  group = new THREE.Group();
  H = 2.4;
  T = 0.1;
  s = 5;
  want = new Set<string>();
  ok: Record<string, { k: number; parts: Part[] }> = {};
  anim: { a: number; b: number; fn: (k: number) => void }[] = [];
  anchors: Record<string, Anchor> = {};
  f: any = {};
  spotLift: THREE.Group | null = null;
  sh = 0.14;
  L = 3;
  W = 2.2;
  type = 'badkamer';

  constructor(M: Materials) {
    this.M = M;
  }

  clear() { this.group.traverse((o: any) => { if (o.geometry) o.geometry.dispose(); }); this.group.clear(); }

  mesh(geo: THREE.BufferGeometry, mat: any, x: number, y: number, z: number, parent?: THREE.Object3D | null, edges: string | false = 'line') {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), this.M[edges]));
    (parent || this.group).add(m); return m;
  }
  box(w: number, h: number, d: number, mat: any, x: number, y: number, z: number, parent?: THREE.Object3D | null, edges?: string | false) { return this.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent, edges); }
  rbox(w: number, h: number, d: number, r: number, mat: any, x: number, y: number, z: number, parent?: THREE.Object3D | null, edges?: string | false) { return this.mesh(new RoundedBoxGeometry(w, h, d, 5, r), mat, x, y, z, parent, edges); }
  cyl(r1: number, r2: number, h: number, mat: any, x: number, y: number, z: number, parent?: THREE.Object3D | null, edges: string | false = 'soft') { return this.mesh(new THREE.CylinderGeometry(r1, r2, h, 40), mat, x, y, z, parent, edges); }
  onWall(g: THREE.Group, wall: string, c: number, parent?: THREE.Object3D) { if (wall === 'back') g.position.set(c, 0, 0); else { g.position.set(0, 0, c); g.rotation.y = Math.PI / 2; } (parent || this.group).add(g); return g; }

  // a part that belongs to an option: it grows from `pivot` (local to parent) when the option is on
  opt(key: string, pivot: THREE.Vector3, parent: THREE.Object3D | null, mode: Part['mode'] = 'y') {
    const w = new THREE.Group(); w.position.copy(pivot);
    const inner = new THREE.Group(); inner.position.copy(pivot).negate();
    w.add(inner); (parent || this.group).add(w);
    (this.ok[key] ||= { k: 0, parts: [] }).parts.push({ w, mode, inner });
    return inner;
  }
  target(key: string) {
    const w = this.want;
    if (key === 'toilet_hung') return HUNG.some((id) => w.has(id));
    if (key === 'toilet_floor') return !HUNG.some((id) => w.has(id));
    if (key === 'toilet_box') return w.has('toiletframe_ombouwen') || w.has('hangtoilet_systeem');
    if (key === 'drain_point') return !w.has('drain');
    if (key === 'tap_bar') return !w.has('inbouwkraan');
    return w.has(key);
  }
  apply(key: string, k: number) {
    const e = eo(k), o = this.ok[key];
    if (key === 'schilderwerk') { this.M.paintK = e; this.M.wallPaint.color.copy(this.M.paint.color).lerp(this.M.sage.color, e); }
    if (key === 'verlaagd_plafond' && this.spotLift) this.spotLift.position.y = this.sh * (1 - e);
    if (!o) return;
    for (const p of o.parts) {
      p.w.visible = k > 0.001;
      if (p.mode === 'y') p.w.scale.set(1, Math.max(0.001, e), 1);
      else if (p.mode === 'u') p.w.scale.setScalar(Math.max(0.001, e));
      else if (p.mode === 'draw') p.draw?.(e);
    }
  }
  setOpts(ids: string[], instant = false) {
    this.want = new Set(ids);
    if (instant) this.syncOpts(true);
  }
  syncOpts(instant: boolean) {
    for (const key of Object.keys(this.ok).concat('schilderwerk')) {
      const o = (this.ok[key] ||= { k: 0, parts: [] });
      if (instant) { o.k = this.target(key) ? 1 : 0; this.apply(key, o.k); }
    }
  }
  // animate options towards what is wanted; returns true while something moves
  tick(dt: number) {
    let moving = false;
    for (const key of Object.keys(this.ok)) {
      const o = this.ok[key], t = this.target(key) ? 1 : 0;
      if (o.k === t) continue;
      o.k = t > o.k ? Math.min(1, o.k + dt * 2.2) : Math.max(0, o.k - dt * 2.6);
      this.apply(key, o.k); moving = true;
    }
    return moving;
  }

  layout(L: number, W: number, type: string) {
    const f: any = { L, W, type };
    if (type === 'wc') {
      f.toilet = { wall: 'back', c: L >= 1.3 ? Math.min(L * 0.42, L - 0.45) : L / 2 };
      if (W >= 1.1) f.handbasin = { wall: 'left', c: Math.min(W - 0.3, Math.max(0.55, W * 0.62)) };
      return f;
    }
    let x = 0, z = 0;
    f.shower = { w: Math.min(0.9, L * 0.5), d: Math.min(0.9, W * 0.6) }; x = f.shower.w; z = f.shower.d;
    if (L - x >= 1.85 && W >= 1.45) { f.bath = { c: x + 0.1 + 0.85 }; x += 1.9; }
    if (W - z >= 0.95) { f.vanity = { wall: 'left', c: z + 0.1 + 0.4, w: 0.8 }; z += 0.95; }
    else if (L - x >= 0.95) { f.vanity = { wall: 'back', c: x + 0.5, w: 0.8 }; x += 0.95; }
    if (W - z >= 0.62) f.toilet = { wall: 'left', c: z + 0.32 };
    else if (L - x >= 0.62) f.toilet = { wall: 'back', c: x + 0.32 };
    return f;
  }

  build(L: number, W: number, type = 'badkamer') {
    this.clear(); this.ok = {};
    const M = this.M, H = this.H, T = this.T, r = rng(9);
    this.L = L; this.W = W; this.type = type;
    const A: Room["anim"] = (this.anim = []);
    const at = (a: number, b: number, fn: (k: number) => void) => A.push({ a, b, fn });
    const show = (o: THREE.Object3D, k: number) => { o.visible = k > 0.001; };
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

    const cutMats = (cuts: number[]) => [0, 1, 2, 3, 4, 5].map((i) => (cuts.includes(i) ? M.cut : M.plaster));
    const slab = this.mesh(new THREE.BoxGeometry(L + T, 0.14, W + T), [M.cut, M.plaster, M.screed, M.plaster, M.cut, M.plaster], L / 2 - T / 2, -0.07, W / 2 - T / 2);
    this.mesh(new THREE.BoxGeometry(L + T, H, T), cutMats([0, 2]), L / 2 - T / 2, H / 2, -T / 2);
    this.mesh(new THREE.BoxGeometry(T, H, W), cutMats([2, 4]), -T / 2, H / 2, W / 2);
    slab.castShadow = false;

    const f = (this.f = this.layout(L, W, type));
    const wcRoom = type === 'wc';

    /* stage 0..1: the old room comes out */
    const ot = 0.15, oh = wcRoom ? 1.2 : 1.8, og = new THREE.BoxGeometry(ot - 0.006, ot - 0.006, 0.01);
    const cells: number[][] = [];
    for (let y = 0; y + ot <= oh + 0.001; y += ot) {
      for (let x = 0; x + ot <= L + 0.001; x += ot) cells.push([x + ot / 2, y + ot / 2, 0.006, 0]);
      for (let z = 0; z + ot <= W + 0.001; z += ot) cells.push([0.006, y + ot / 2, z + ot / 2, 1]);
    }
    const oldTiles = new THREE.InstancedMesh(og, M.oldTile, cells.length);
    oldTiles.castShadow = true; oldTiles.receiveShadow = true;
    const od = cells.map((c) => ({ c, d: r() * 0.55 + (1 - c[1] / oh) * 0.1, sx: (r() - 0.5) * 3, sz: (r() - 0.5) * 3 }));
    const dm = new THREE.Object3D();
    const placeOld = (s: number) => {
      od.forEach((o, i) => {
        const k = clamp((s - o.d) / 0.3), kk = k * k;
        const [x, y, z, wall] = o.c;
        dm.position.set(x + (wall ? kk * 0.35 : 0), y - kk * (y + 0.05), z + (wall ? 0 : kk * 0.35));
        dm.rotation.set(o.sx * kk, wall ? Math.PI / 2 : 0, o.sz * kk);
        const sc = k >= 1 ? 0 : 1 - kk * 0.2; dm.scale.set(sc, sc, sc);
        dm.updateMatrix(); oldTiles.setMatrixAt(i, dm.matrix);
      });
      oldTiles.instanceMatrix.needsUpdate = true;
    };
    placeOld(0); this.group.add(oldTiles);
    at(0, 1, (k) => { placeOld(k); oldTiles.visible = k < 1; });
    const oldG = new THREE.Group(); this.group.add(oldG);
    if (!wcRoom && L >= 2.0) this.rbox(1.6, 0.5, 0.7, 0.04, M.oldFix, 0.9, 0.25, 0.36, oldG);
    this.rbox(0.38, 0.4, 0.6, 0.08, M.oldFix, wcRoom ? Math.min(L / 2, L - 0.4) : 0.3, 0.2, wcRoom ? 0.32 : Math.max(0.5, W - 0.5), oldG).rotation.y = wcRoom ? 0 : Math.PI / 2;
    at(0.45, 0.95, (k) => { const e = k * k; oldG.position.y = -e * 0.5; oldG.scale.setScalar(1 - e * 0.98); show(oldG, 1 - k); });

    /* stage 1..2: pipes */
    const pipe = (pts: number[][], mat: any, rad: number, a: number, b: number) => {
      const path = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(V(pts[i - 1][0], pts[i - 1][1], pts[i - 1][2]), V(pts[i][0], pts[i][1], pts[i][2])));
      const segs = 48 * (pts.length - 1), geo = new THREE.TubeGeometry(path, segs, rad, 10, false);
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; this.group.add(m);
      const sink = pts.every((p) => p[1] <= 0.03) ? [0, -0.05, 0] : pts.every((p) => p[2] <= 0.07) ? [0, 0, -0.08] : [-0.08, 0, 0];
      at(2.0, 2.3, (k) => { const e = eo(k); m.position.set(sink[0] * e, sink[1] * e, sink[2] * e); });
      at(a, b, (k) => { geo.setDrawRange(0, Math.floor(eio(k) * segs) * 10 * 6); m.visible = k > 0.001; });
      return m;
    };
    const wallPt = (wall: string, c: number, y: number, off = 0.025) => (wall === 'back' ? [c, y, off] : [off, y, c]);
    const supply = (wall: string, c: number, y: number, a: number, b: number) => {
      pipe([wallPt(wall, c - 0.04, 0.02), wallPt(wall, c - 0.04, y)], M.copper, 0.012, a, b);
      pipe([wallPt(wall, c + 0.04, 0.02, 0.045), wallPt(wall, c + 0.04, y, 0.045)], M.copper, 0.012, a + 0.08, b + 0.08);
    };
    const drain = (wall: string, c: number, y: number, a: number, b: number, rad = 0.025) => pipe([wallPt(wall, c, 0.02, 0.06), wallPt(wall, c, y, 0.06)], M.pvc, rad, a, b);
    pipe([[0.03, 0.02, Math.max(0.1, W - 0.05)], [0.03, 0.02, 0.03], [L - 0.05, 0.02, 0.03]], M.copper, 0.013, 1.0, 1.45);
    if (f.shower) { supply('back', f.shower.w / 2, 2.05, 1.3, 1.75); pipe([[f.shower.w / 2, 0.015, f.shower.d * 0.8], [f.shower.w / 2, 0.015, 0.06]], M.pvc, 0.022, 1.2, 1.5); }
    if (f.bath) supply('back', f.bath.c + 0.7, 0.45, 1.45, 1.75);
    if (f.vanity) { supply(f.vanity.wall, f.vanity.c, 0.95, 1.5, 1.85); drain(f.vanity.wall, f.vanity.c + 0.12, 0.62, 1.55, 1.85); }
    if (f.handbasin) supply(f.handbasin.wall, f.handbasin.c, 0.9, 1.4, 1.75);
    if (f.toilet) drain(f.toilet.wall, f.toilet.c, 0.95, 1.55, 1.95, 0.05);

    /* stage 2..3: tiles */
    const tf = wcRoom ? 0.3 : 0.6, gap = 0.004, th = 0.012;
    const lay = (mesh: THREE.Object3D, a: number, b: number, from: number[]) => { const p = mesh.position.clone(); at(a, b, (k) => { const e = eo(k); mesh.visible = k > 0.001; mesh.position.set(p.x + from[0] * (1 - e), p.y + from[1] * (1 - e), p.z + from[2] * (1 - e)); mesh.scale.setScalar(0.85 + 0.15 * e); }); };
    const nx = Math.ceil(L / tf - 0.01), nz = Math.ceil(W / tf - 0.01);
    for (let zi = 0; zi < nz; zi++) for (let xi = 0; xi < nx; xi++) {
      const w = Math.min(tf, L - xi * tf), d = Math.min(tf, W - zi * tf);
      const m = this.box(w - gap, th, d - gap, M.tileF, xi * tf + w / 2, th / 2, zi * tf + d / 2, null, 'soft');
      const o = (xi + zi) / (nx + nz - 2 || 1);
      lay(m, 2 + o * 0.42, 2.18 + o * 0.42, [0, 0.25, 0]);
    }
    const tw = wcRoom ? 0.3 : 0.6, tH = wcRoom ? 0.6 : 1.2, rowsB = 2, rowsL = wcRoom ? 2 : 1;
    const wallTiles = (wall: string, len: number, rows: number, a0: number) => {
      const n = Math.ceil(len / tw - 0.01);
      for (let rI = 0; rI < rows; rI++) for (let k = 0; k < n; k++) {
        const w = Math.min(tw, len - k * tw), c = k * tw + w / 2, y = rI * tH + tH / 2;
        const m = wall === 'back' ? this.box(w - gap, tH - gap, th, M.tileW, c, y, th / 2, null, 'soft') : this.box(th, tH - gap, w - gap, M.tileW, th / 2, y, c, null, 'soft');
        const o = (rI * n + k) / (rows * n);
        lay(m, a0 + o * 0.42, a0 + 0.16 + o * 0.42, wall === 'back' ? [0, 0, 0.3] : [0.3, 0, 0]);
      }
    };
    wallTiles('back', L, rowsB, 2.4);
    wallTiles('left', W, rowsL, 2.45);
    const paintTop = rowsL * tH;
    const paint = this.box(0.004, H - paintTop, W, M.wallPaint, 0.003, paintTop + (H - paintTop) / 2, W / 2, null, false);
    paint.scale.y = 0.001;
    const paintBase = paint.position.y - (H - paintTop) / 2;

    // option: underfloor heating, a pipe that lays itself in loops over the open floor
    {
      const x0 = f.shower ? Math.min(L - 0.3, f.shower.w + 0.15) : 0.2, x1 = L - 0.18;
      const z0 = 0.2, z1 = W - 0.18, step = 0.16, pts: THREE.Vector3[] = [];
      if (x1 - x0 > 0.3 && z1 - z0 > 0.3) {
        let dir = 1;
        for (let z = z0; z <= z1 + 0.001; z += step) { const a = dir > 0 ? x0 : x1, b = dir > 0 ? x1 : x0; pts.push(V(a, th + 0.006, z), V(b, th + 0.006, z)); dir = -dir; }
        const path = new THREE.CurvePath<THREE.Vector3>(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
        const segs = 30 * pts.length, geo = new THREE.TubeGeometry(path, segs, 0.007, 6, false);
        const inner = this.opt('vloerverwarming', V(0, 0, 0), null, 'draw');
        const m = new THREE.Mesh(geo, M.copper); inner.add(m);
        this.ok.vloerverwarming.parts[0].draw = (e: number) => geo.setDrawRange(0, Math.floor(e * segs) * 6 * 6);
      }
    }

    /* stage 3..4: fixtures drop in */
    const drop = (g: THREE.Group, a: number, b: number) => { const y0 = g.position.y; at(a, b, (k) => { g.visible = k > 0.001; g.position.y = y0 + (1 - back(k)) * 1.1; }); };
    const ax: Record<string, Anchor> = (this.anchors = {});
    if (f.shower) {
      const g = new THREE.Group(), w = f.shower.w, d = f.shower.d, armL = Math.min(0.42, d / 2);
      // concealed tap: rain head on an arm and a flush valve plate
      const conc = this.opt('inbouwkraan', V(w / 2, 1.1, 0.02), g, 'u');
      this.cyl(0.12, 0.12, 0.014, M.black, w / 2, 2.1, armL, conc);
      this.box(0.02, 0.02, armL, M.black, w / 2, 2.12, armL / 2, conc, false);
      this.box(0.1, 0.1, 0.03, M.black, w / 2, 1.1, 0.03, conc);
      // without it: a shower bar on the wall
      const bar = this.opt('tap_bar', V(w / 2, 1.1, 0.02), g, 'u');
      this.cyl(0.011, 0.011, 0.9, M.black, w / 2 + 0.12, 1.35, 0.05, bar, false);
      this.box(0.16, 0.05, 0.06, M.black, w / 2, 1.0, 0.04, bar, false);
      this.cyl(0.04, 0.03, 0.18, M.black, w / 2 + 0.12, 1.72, 0.08, bar, false).rotation.x = 0.5;
      // linear drain, or a small point drain
      const lin = this.opt('drain', V(w / 2, 0.016, d - 0.12), g, 'u');
      this.box(Math.min(0.6, w * 0.7), 0.006, 0.05, M.black, w / 2, 0.016, d - 0.12, lin, false);
      const pt = this.opt('drain_point', V(w / 2, 0.016, d / 2), g, 'u');
      this.box(0.1, 0.006, 0.1, M.black, w / 2, 0.016, d / 2, pt, false);
      this.onWall(g, 'back', 0); drop(g, 3.0, 3.35);
      const glass = this.box(0.008, 2.0, d, M.glass, w, 1.02, d / 2, null, 'line'); glass.castShadow = false;
      at(3.25, 3.6, (k) => { glass.visible = k > 0.001; M.glass.opacity = 0.22 * k; glass.scale.y = Math.max(0.001, eo(k)); glass.position.y = 0.02 + eo(k) * 1.0; });
      ax.shower = V(w / 2, 1.4, d / 2);
    }
    if (f.bath) {
      const g = new THREE.Group();
      this.rbox(1.7, 0.56, 0.78, 0.24, M.ceramic, 0, 0.28, 0.5, g, false);
      this.rbox(1.5, 0.004, 0.58, 0.002, M.rim, 0, 0.561, 0.5, g, 'soft');
      this.cyl(0.015, 0.015, 1.0, M.black, 0.98, 0.5, 0.5, g, false);
      this.box(0.02, 0.02, 0.16, M.black, 0.98, 1.0, 0.43, g, false);
      this.onWall(g, 'back', f.bath.c); drop(g, 3.1, 3.5);
      ax.bath = V(f.bath.c, 0.56, 0.5);
    }
    if (f.vanity) {
      const g = new THREE.Group(), w = f.vanity.w;
      this.box(w, 0.42, 0.46, M.oak, 0, 0.71, 0.23, g);
      this.box(w + 0.02, 0.04, 0.48, M.stone, 0, 0.94, 0.24, g);
      this.cyl(0.19, 0.15, 0.13, M.ceramic, 0, 1.025, 0.26, g);
      this.box(0.02, 0.02, 0.17, M.black, 0, 1.17, 0.085, g, false);
      this.cyl(0.34, 0.34, 0.016, M.mirror, 0, 1.62, 0.03, g).rotation.x = Math.PI / 2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.008, 8, 64), M.led); ring.position.set(0, 1.62, 0.02); g.add(ring);
      // option: electrical work, two sockets beside the mirror
      const el = this.opt('elektra', V(w / 2 + 0.2, 1.15, 0.01), g, 'u');
      this.box(0.08, 0.08, 0.012, M.plate, w / 2 + 0.16, 1.15, 0.006, el);
      this.box(0.08, 0.08, 0.012, M.plate, w / 2 + 0.25, 1.15, 0.006, el);
      this.onWall(g, f.vanity.wall, f.vanity.c); drop(g, 3.25, 3.65);
      ax.vanity = f.vanity.wall === 'back' ? V(f.vanity.c, 0.95, 0.3) : V(0.3, 0.95, f.vanity.c);
    }
    if (f.handbasin) {
      const g = new THREE.Group();
      this.box(0.42, 0.12, 0.24, M.ceramic, 0, 0.84, 0.12, g);
      this.box(0.02, 0.02, 0.1, M.black, 0, 0.98, 0.05, g, false);
      const el = this.opt('elektra', V(0.36, 1.15, 0.01), g, 'u');
      this.box(0.08, 0.08, 0.012, M.plate, 0.36, 1.15, 0.006, el);
      this.onWall(g, f.handbasin.wall, f.handbasin.c); drop(g, 3.25, 3.65);
    }
    if (f.toilet) {
      const g = new THREE.Group(), boxW = wcRoom ? Math.min(L, 1.0) : 0.62;
      // boxed-in frame: a tiled ledge behind the toilet
      const bx = this.opt('toilet_box', V(0, 0, 0.11), g, 'y');
      this.box(boxW, 1.12, 0.2, M.tileW, 0, 0.56, 0.1, bx);
      this.box(boxW, 0.02, 0.22, M.stone, 0, 1.13, 0.11, bx);
      // wall-hung toilet with a flush plate
      const hung = this.opt('toilet_hung', V(0, 0.42, 0.3), g, 'u');
      this.rbox(0.37, 0.3, 0.55, 0.1, M.ceramic, 0, 0.42, 0.3, hung, false);
      this.rbox(0.33, 0.012, 0.47, 0.004, M.rim, 0, 0.575, 0.32, hung, 'soft');
      this.box(0.24, 0.16, 0.012, M.black, 0, 1.0, 0.006, hung, 'soft');
      // standing toilet with a cistern on the wall
      const stand = this.opt('toilet_floor', V(0, 0.2, 0.3), g, 'u');
      this.rbox(0.36, 0.42, 0.6, 0.1, M.ceramic, 0, 0.21, 0.34, stand, false);
      this.rbox(0.38, 0.36, 0.16, 0.04, M.ceramic, 0, 0.62, 0.08, stand, false);
      this.onWall(g, f.toilet.wall, f.toilet.c); drop(g, 3.4, 3.8);
      ax.toilet = f.toilet.wall === 'back' ? V(f.toilet.c, 0.5, 0.3) : V(0.3, 0.5, f.toilet.c);
    }

    /* stage 4..5: finishing */
    at(4.0, 4.5, (k) => { paint.visible = k > 0.001; paint.scale.y = Math.max(0.001, eo(k)); paint.position.y = paintBase + (H - paintTop) * eo(k) / 2; });
    const sof = new THREE.Group(), sd = 0.42, sh = (this.sh = 0.14);
    this.group.add(sof);
    const pl = this.opt('verlaagd_plafond', V(L / 2, H, sd / 2), sof, 'y');
    this.box(L, sh, sd, M.paint, L / 2, H - sh / 2, sd / 2, pl);
    this.box(sd, sh, W - sd, M.paint, sd / 2, H - sh / 2, sd + (W - sd) / 2, pl);
    this.spotLift = new THREE.Group(); sof.add(this.spotLift);
    const sp = this.opt('spotjes', V(L / 2, H - sh, sd / 2), this.spotLift, 'y');
    const spot = (x: number, z: number) => {
      this.cyl(0.035, 0.035, 0.01, M.led, x, H - sh - 0.004, z, sp, false);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 40, 1, true), M.beam); cone.position.set(x, H - sh - 0.75, z); sp.add(cone);
    };
    for (let x = 0.6; x < L - 0.2; x += 0.9) spot(x, sd / 2);
    for (let z = sd + 0.5; z < W - 0.2; z += 0.9) spot(sd / 2, z);
    at(4.3, 4.75, (k) => { sof.visible = k > 0.001; sof.position.y = (1 - eo(k)) * 0.6; });
    // option: a lit niche in the back wall, above the bath or the toilet
    const nc = f.bath ? f.bath.c : f.toilet && f.toilet.wall === 'back' ? f.toilet.c : L * 0.6;
    const nw = Math.min(1.1, L * 0.45), ny = f.bath ? 1.32 : 1.3;
    const ni = this.opt('niche', V(nc, ny - 0.15, th), null, 'u');
    this.box(nw, 0.3, 0.012, M.niche, nc, ny - 0.15, th + 0.007, ni, 'line');
    this.box(nw, 0.02, 0.1, M.tileW, nc, ny - 0.31, th + 0.05, ni, 'soft');
    this.box(nw - 0.04, 0.012, 0.02, M.led, nc, ny - 0.012, th + 0.02, ni, false);
    at(4.6, 5, (k) => { const v = eio(k); M.led.color.setScalar(v); M.beam.opacity = 0.075 * v; });
    ax.ceiling = V(L * 0.55, H - sh, sd / 2);
    ax.paint = V(0.01, paintTop + (H - sh - paintTop) * 0.35, W * 0.82);
    ax.wall = V(0.01, paintTop + (H - sh - paintTop) * 0.7, W * 0.45);
    ax.floor = V(L * 0.72, 0.01, W * 0.78);
    ax.niche = V(nc, ny - 0.15, th);
    ax.room = V(L * 0.5, 1.2, W * 0.5);
    ax.corner = V(L, 0, W);
    if (!f.toilet) ax.toilet = null;
    this.syncOpts(true);
    this.stage(this.s);
  }

  stage(s: number) { this.s = s; for (const a of this.anim) a.fn(clamp((s - a.a) / (a.b - a.a))); }
}
