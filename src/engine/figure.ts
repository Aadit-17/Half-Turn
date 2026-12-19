import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { KitPattern } from '../shared/types';
import { clamp } from './math';
import { rng } from './rng';

export interface Kit {
  shirt: number;
  /** Shirt design and its second colour. */
  pattern?: KitPattern;
  alt?: number;
  shorts: number;
  socks: number;
  boots: number;
  ink: string;
}

export const KEEPER_KITS: [Kit, Kit] = [
  { shirt: 0x2bb673, shorts: 0x1b1b1b, socks: 0x2bb673, boots: 0x151515, ink: '#10331f' },
  { shirt: 0xf2c230, shorts: 0x1b1b1b, socks: 0xf2c230, boots: 0x151515, ink: '#3a2a00' },
];

const hex = (c: string) => parseInt(c.replace('#', ''), 16);
const luma = (n: number) => (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
const rgbDist = (a: number, b: number) =>
  Math.hypot(((a >> 16) & 255) - ((b >> 16) & 255), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255));

/** WCAG relative luminance of a 0xRRGGBB colour. */
function relLum(n: number) {
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch((n >> 16) & 255) + 0.7152 * ch((n >> 8) & 255) + 0.0722 * ch(n & 255);
}

/** Near-black or white, whichever has the higher contrast ratio on this shirt. */
function inkFor(shirt: number) {
  const l = relLum(shirt);
  return (l + 0.05) / (relLum(0x15181d) + 0.05) > 1.05 / (l + 0.05) ? '#15181d' : '#ffffff';
}

export function kitOf(color: string, trim: string, pattern?: KitPattern, alt?: string): Kit {
  const shirt = hex(color);
  return { pattern, alt: alt ? hex(alt) : hex(trim), shirt, shorts: hex(trim), socks: shirt, boots: 0x151515, ink: inkFor(shirt) };
}

/** The away side switches to a plain change kit when its colours would be confused with ours. */
export function awayKit(home: Kit, color: string, trim: string, pattern?: KitPattern, alt?: string): Kit {
  const k = kitOf(color, trim, pattern, alt);
  if (rgbDist(home.shirt, k.shirt) > 120) return k;
  // A change kit still looks like the club: its second colour as the shirt, or white or navy
  // with the club colour on the sleeves.
  const second = alt ?? trim;
  if (rgbDist(home.shirt, hex(second)) > 160) return kitOf(second, color, pattern === 'plain' ? 'plain' : 'sleeves', color);
  return luma(home.shirt) > 0.5 ? kitOf('#1d2230', color, 'sleeves', color) : kitOf('#f4f4f0', '#15181d', 'sleeves', color);
}

const SKINS = [0xffe0c4, 0xf5d0a9, 0xeac086, 0xd8a374, 0xc68642, 0xa86b3c, 0x8d5524, 0x6b3e26, 0x4a2c1d, 0x3b2219];
const HAIRS = [0x161210, 0x161210, 0x2b1d14, 0x4a3020, 0x6e4a2c, 0x9c7240, 0xcfa86a, 0xe6d3a3, 0x8e3b1c, 0x8b8b88, 0x1d1d22];
const SOLES = [0xffffff, 0xd8ff3a, 0xff6a1a, 0x3aa0ff, 0xe6e6e6, 0xff3a6a];

// Vertex colour slots: the body geometry is shared and only its colour attribute differs per player.
const enum S { Shirt, ShirtIn, Trim, Shorts, ShortsIn, Sock, Band, Boot, Sole, Skin, Jaw, Hair, Socket, Brow }
const SLOTS = 14;

const enum Hair { Buzz, Crop, Top, Afro, Bald, Long, Curly }
const STYLE_ODDS = [2, 3, 2, 1, 0.7, 1, 1.3];

// Bones: indices into Figure.bones; positions are the bind pose in figure space (metres).
const enum B { Pelvis, Chest, Neck, Head, ArmL, ForeL, HandL, ArmR, ForeR, HandR, ThighL, ShinL, FootL, ThighR, ShinR, FootR }
const HIP_Y = 0.93;
const BONES: [number, number, number, number][] = [
  [-1, 0, HIP_Y, 0],
  [B.Pelvis, 0, 1.05, 0],
  [B.Chest, 0, 1.5, 0.004],
  [B.Neck, 0, 1.59, 0.006],
  [B.Chest, -0.175, 1.445, 0.006],
  [B.ArmL, -0.175, 1.165, 0.006],
  [B.ForeL, -0.175, 0.915, 0.006],
  [B.Chest, 0.175, 1.445, 0.006],
  [B.ArmR, 0.175, 1.165, 0.006],
  [B.ForeR, 0.175, 0.915, 0.006],
  [B.Pelvis, -0.092, HIP_Y, 0],
  [B.ThighL, -0.092, 0.5, 0],
  [B.ShinL, -0.092, 0.08, 0],
  [B.Pelvis, 0.092, HIP_Y, 0],
  [B.ThighR, 0.092, 0.5, 0],
  [B.ShinR, 0.092, 0.08, 0],
];
const THIGH = 0.43;
const SHIN = 0.42;
const ANKLE_H = 0.08;

const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------------------------------------------------------- geometry

/** One ring of a loft: position t along the axis, half-extents a/b, centre offset ca/cb, colour slot. */
type Ring = [t: number, a: number, b: number, ca: number, cb: number, slot: S];

/** A tube through elliptical (superellipse when pw > 2) rings, along y or z, with smooth normals. */
function loft(rings: Ring[], seg: number, axis: 'y' | 'z', at: THREE.Vector3, pw = 2, caps = true) {
  const pos: number[] = [];
  const slots: S[] = [];
  const idx: number[] = [];
  const e = 2 / pw;
  const spow = (v: number) => Math.sign(v) * Math.abs(v) ** e;
  for (const [t, a, b, ca, cb, s] of rings) {
    for (let j = 0; j < seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const u = ca + a * spow(Math.cos(th));
      const w = cb + b * spow(Math.sin(th));
      if (axis === 'y') pos.push(at.x + u, at.y + t, at.z + w);
      else pos.push(at.x + u, at.y + w, at.z + t);
      slots.push(s);
    }
  }
  const n = rings.length;
  for (let r = 0; r < n - 1; r++) {
    for (let j = 0; j < seg; j++) {
      const a = r * seg + j;
      const b = r * seg + ((j + 1) % seg);
      const c = a + seg;
      const d = b + seg;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (caps) {
    for (const [r, flip] of [[0, true], [n - 1, false]] as [number, boolean][]) {
      const [t, , , ca, cb, s] = rings[r];
      const ci = pos.length / 3;
      if (axis === 'y') pos.push(at.x + ca, at.y + t, at.z + cb);
      else pos.push(at.x + ca, at.y + cb, at.z + t);
      slots.push(s);
      for (let j = 0; j < seg; j++) {
        const a = r * seg + j;
        const b = r * seg + ((j + 1) % seg);
        if (flip) idx.push(ci, a, b);
        else idx.push(ci, b, a);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Rings may run either way along the axis; flip the winding if the normals came out inward.
  const mid = Math.floor(n / 2) * seg;
  const p = new THREE.Vector3().fromBufferAttribute(g.attributes.position, mid);
  const nr = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, mid);
  const [t, , , ca, cb] = rings[Math.floor(n / 2)];
  const centre = axis === 'y' ? new THREE.Vector3(at.x + ca, at.y + t, at.z + cb) : new THREE.Vector3(at.x + ca, at.y + cb, at.z + t);
  if (nr.dot(p.sub(centre)) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx);
    g.computeVertexNormals();
  }
  return { g, slots };
}

type Weights = (p: THREE.Vector3) => [number, number, number];
const rigid = (b: B): Weights => () => [b, b, 0];
/** Blend from bone a (at y0) to bone b (at y1) along height, so cloth bends instead of shearing. */
const blendY = (a: B, b: B, y0: number, y1: number): Weights => (p) => [a, b, smooth(y0, y1, p.y)];

class Builder {
  pos: number[] = [];
  nrm: number[] = [];
  idx: number[] = [];
  slot: number[] = [];
  si: number[] = [];
  sw: number[] = [];
  private v = new THREE.Vector3();

  add(g: THREE.BufferGeometry, slot: S | S[] | ((p: THREE.Vector3) => S), w: Weights) {
    const base = this.pos.length / 3;
    const P = g.attributes.position;
    const N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      this.v.fromBufferAttribute(P, i);
      this.pos.push(this.v.x, this.v.y, this.v.z);
      this.nrm.push(N.getX(i), N.getY(i), N.getZ(i));
      this.slot.push(typeof slot === 'number' ? slot : Array.isArray(slot) ? slot[i] : slot(this.v));
      const [a, b, t] = w(this.v);
      this.si.push(a, b, 0, 0);
      this.sw.push(1 - t, t, 0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.idx.push(base + i);
  }

  loft(rings: Ring[], seg: number, axis: 'y' | 'z', at: THREE.Vector3, w: Weights, pw = 2, caps = true) {
    const { g, slots } = loft(rings, seg, axis, at, pw, caps);
    this.add(g, slots, w);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    return { g, slots: Uint8Array.from(this.slot) };
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const bindPos = (b: B) => V(BONES[b][1], BONES[b][2], BONES[b][3]);

// Torso rings (y, rx, rz, cz): ribcage and chest forward, hem flared over the shorts.
const TORSO: [number, number, number, number][] = [
  [0.966, 0.156, 0.114, 0.004],
  [0.955, 0.176, 0.13, 0.004],
  [1.0, 0.168, 0.124, 0.002],
  [1.08, 0.152, 0.11, 0],
  [1.17, 0.158, 0.114, -0.004],
  [1.26, 0.17, 0.124, -0.011],
  [1.34, 0.182, 0.13, -0.015],
  [1.41, 0.19, 0.122, -0.011],
  [1.45, 0.186, 0.108, -0.004],
  [1.48, 0.15, 0.092, 0.002],
  [1.505, 0.1, 0.076, 0.003],
  [1.522, 0.07, 0.062, 0.002],
];
const TORSO_PW = 2.5;

function torsoAt(y: number) {
  let i = 1;
  while (i < TORSO.length - 1 && TORSO[i][0] < y) i++;
  const a = TORSO[i - 1];
  const b = TORSO[i];
  const t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  return { rx: lerp(a[1], b[1], t), rz: lerp(a[2], b[2], t), cz: lerp(a[3], b[3], t) };
}
/** Distance of the shirt surface from the spine axis at (x, y), on the back (+1) or chest (-1). */
function torsoZ(x: number, y: number, side: number) {
  const { rx, rz, cz } = torsoAt(y);
  const k = Math.min(0.98, Math.abs(x / rx) ** TORSO_PW);
  return cz + side * rz * (1 - k) ** (1 / TORSO_PW);
}

// Head: an ellipsoid crown (shared with the hair) over a narrower jaw and chin.
const HEAD_C = V(0, 1.68, 0.006);
const HEAD_R = V(0.079, 0.12, 0.101);

function hairCap(style: Hair) {
  const p = {
    [Hair.Buzz]: { base: 0.07, top: 0.02, front: 0, noise: 0.004, theta: 0.6, tilt: 0.8 },
    [Hair.Crop]: { base: 0.1, top: 0.12, front: 0.02, noise: 0.01, theta: 0.6, tilt: 0.8 },
    [Hair.Top]: { base: 0.07, top: 0.3, front: 0.12, noise: 0.025, theta: 0.6, tilt: 0.78 },
    [Hair.Afro]: { base: 0.3, top: 0.3, front: 0.02, noise: 0.07, theta: 0.6, tilt: 0.72 },
    [Hair.Bald]: { base: 0, top: 0, front: 0, noise: 0, theta: 0, tilt: 0 },
    [Hair.Long]: { base: 0.19, top: 0.2, front: 0.04, noise: 0.02, theta: 0.68, tilt: 0.72 },
    [Hair.Curly]: { base: 0.17, top: 0.16, front: 0.02, noise: 0.08, theta: 0.6, tilt: 0.76 },
  }[style];
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * p.theta);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const pos = g.attributes.position;
  const d = new THREE.Vector3();
  const tilt = new THREE.Euler(p.tilt, 0, 0);
  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).applyEuler(tilt);
    const lump = Math.sin(d.x * 23 + d.y * 7) * Math.sin(d.z * 19 - d.y * 11) * Math.sin(d.y * 29 + d.x * 5);
    const t = 1 + p.base + p.top * Math.max(0, d.y) ** 2 + p.front * Math.max(0, -d.z) * Math.max(0, d.y) + p.noise * lump;
    pos.setXYZ(i, HEAD_C.x + d.x * HEAD_R.x * t, HEAD_C.y + d.y * HEAD_R.y * t, HEAD_C.z + d.z * HEAD_R.z * t);
  }
  g.computeVertexNormals();
  return g;
}

const gauss = (v: number, w: number) => Math.exp(-((v / w) ** 2));
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

/** One closed head mesh: the jaw eases into the crown ellipsoid, and nose, brow, eye sockets
 *  and ears are sculpted in as displacements so nothing is stuck on. */
function headGeometry() {
  const keys: [number, number, number, number][] = [
    [1.562, 0.016, 0.014, -0.074],
    [1.57, 0.036, 0.036, -0.056],
    [1.585, 0.057, 0.062, -0.034],
    [1.605, 0.068, 0.082, -0.016],
    [1.63, 0.075, 0.094, -0.004],
    [1.655, 0.077, 0.099, 0.003],
  ];
  for (const y of [1.68, 1.71, 1.738, 1.762, 1.781, 1.794, 1.8]) {
    const f = Math.sqrt(Math.max(0.0004, 1 - ((y - HEAD_C.y) / HEAD_R.y) ** 2));
    keys.push([y, HEAD_R.x * f, HEAD_R.z * f, HEAD_C.z]);
  }
  const rings: Ring[] = [];
  for (let i = 0; i < keys.length - 1; i++) {
    const k = (j: number) => keys[clamp(j, 0, keys.length - 1)];
    for (let s = 0; s < 3; s++) {
      const t = s / 3;
      const v = [0, 1, 2, 3].map((c) => catmull(k(i - 1)[c], k(i)[c], k(i + 1)[c], k(i + 2)[c], t));
      rings.push([v[0], v[1], v[2], 0, v[3], S.Skin]);
    }
  }
  const last = keys[keys.length - 1];
  rings.push([last[0], last[1], last[2], 0, last[3], S.Skin]);

  const { g } = loft(rings, 28, 'y', V(0, 0, 0));
  const pos = g.attributes.position;
  const slots: S[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    const front = smooth(-0.05, -0.088, z);
    const ax = Math.abs(x);
    const socket = gauss(y - 1.676, 0.009) * gauss(ax - 0.03, 0.014) * front;
    const brow = gauss(y - 1.692, 0.008) * gauss(ax - 0.03, 0.022) * front;
    z -= 0.024 * gauss(x, 0.011) * (gauss(y - 1.645, 0.016) + 0.45 * gauss(y - 1.672, 0.014)) * front;
    z -= 0.007 * gauss(y - 1.692, 0.009) * gauss(x, 0.05) * front;
    z += 0.008 * socket;
    const ear = gauss(y - 1.662, 0.02) * gauss(z - 0.012, 0.014) * smooth(0.05, 0.075, ax);
    pos.setXYZ(i, x + Math.sign(x) * 0.013 * ear, y, z);
    slots.push(socket > 0.45 ? S.Socket : brow > 0.5 ? S.Brow : y < 1.628 && z < 0.02 ? S.Jaw : S.Skin);
  }
  g.computeVertexNormals();
  return { g, slots };
}

function buildBody(style: Hair) {
  const b = new Builder();
  const O = V(0, 0, 0);

  // Shirt torso and collar.
  b.loft(
    TORSO.map(([y, rx, rz, cz], i) => [y, rx, rz, 0, cz, i === 0 ? S.ShirtIn : S.Shirt] as Ring),
    16, 'y', O, blendY(B.Pelvis, B.Chest, 0.98, 1.22), TORSO_PW,
  );
  b.loft(
    [
      [1.505, 0.08, 0.072, 0, 0.002, S.Trim],
      [1.533, 0.074, 0.066, 0, 0.002, S.Trim],
      [1.538, 0.064, 0.058, 0, 0.002, S.ShirtIn],
    ],
    16, 'y', O, rigid(B.Chest), 2, false,
  );

  // Shorts: a seat block on the pelvis, plus loose leg tubes that follow the thighs at the hem.
  b.loft(
    [
      [1.03, 0.15, 0.108, 0, 0.004, S.Shorts],
      [0.97, 0.168, 0.122, 0, 0.006, S.Shorts],
      [0.9, 0.178, 0.13, 0, 0.008, S.Shorts],
      [0.85, 0.15, 0.112, 0, 0.006, S.Shorts],
      [0.815, 0.075, 0.07, 0, 0.004, S.Shorts],
      [0.805, 0.02, 0.02, 0, 0, S.Shorts],
    ],
    14, 'y', O, rigid(B.Pelvis), 2.4,
  );

  for (const side of [-1, 1]) {
    const L = side < 0;
    const hip = bindPos(L ? B.ThighL : B.ThighR);
    const knee = bindPos(L ? B.ShinL : B.ShinR);
    const ankle = bindPos(L ? B.FootL : B.FootR);
    const thigh = L ? B.ThighL : B.ThighR;
    const shin = L ? B.ShinL : B.ShinR;
    const foot = L ? B.FootL : B.FootR;

    b.loft(
      [
        [0.05, 0.075, 0.1, -side * 0.012, 0.004, S.Shorts],
        [0, 0.1, 0.112, side * 0.002, 0.004, S.Shorts],
        [-0.13, 0.105, 0.108, side * 0.006, 0, S.Shorts],
        [-0.192, 0.102, 0.104, side * 0.006, 0, S.Shorts],
        [-0.193, 0.102, 0.104, side * 0.006, 0, S.Trim],
        [-0.212, 0.101, 0.103, side * 0.006, 0, S.Trim],
        [-0.214, 0.088, 0.09, side * 0.004, 0, S.ShortsIn],
      ],
      14, 'y', hip,
      (p) => [B.Pelvis, thigh, 0.35 + 0.65 * smooth(hip.y + 0.04, hip.y - 0.17, p.y)],
      2, false,
    );
    b.loft(
      [
        [0.06, 0.06, 0.065, 0, 0.004, S.Skin],
        [0, 0.084, 0.09, 0, 0, S.Skin],
        [-0.08, 0.086, 0.088, side * 0.003, -0.006, S.Skin],
        [-0.18, 0.078, 0.08, side * 0.002, -0.008, S.Skin],
        [-0.28, 0.066, 0.068, 0, -0.004, S.Skin],
        [-0.36, 0.056, 0.058, 0, -0.002, S.Skin],
        [-0.41, 0.051, 0.054, 0, -0.008, S.Skin],
        [-0.445, 0.032, 0.034, 0, -0.004, S.Skin],
      ],
      12, 'y', hip, rigid(thigh),
    );
    // Knee and shin: skin just below the knee, then the sock with its band, calf and shin pad.
    b.loft(
      [
        [0.035, 0.03, 0.03, 0, -0.006, S.Skin],
        [0.012, 0.049, 0.052, 0, -0.006, S.Skin],
        [-0.045, 0.05, 0.053, 0, 0, S.Skin],
        [-0.052, 0.045, 0.047, 0, 0.002, S.Band],
        [-0.058, 0.057, 0.06, 0, 0.004, S.Band],
        [-0.098, 0.06, 0.064, 0, 0.007, S.Band],
        [-0.1, 0.06, 0.064, 0, 0.007, S.Sock],
        [-0.15, 0.061, 0.066, 0, 0.011, S.Sock],
        [-0.21, 0.055, 0.058, 0, 0.004, S.Sock],
        [-0.29, 0.045, 0.047, 0, 0, S.Sock],
        [-0.37, 0.035, 0.037, 0, 0.003, S.Sock],
        [-0.42, 0.034, 0.037, 0, 0.005, S.Sock],
        [-0.44, 0.02, 0.02, 0, 0.004, S.Sock],
      ],
      12, 'y', knee, rigid(shin),
    );
    // Boot: lofted heel to toe, boxy section, flat sole slab underneath.
    b.loft(
      [
        [0.058, 0.016, 0.026, 0, -0.035, S.Boot],
        [0.047, 0.036, 0.05, 0, -0.03, S.Boot],
        [0.02, 0.043, 0.062, 0, -0.018, S.Boot],
        [-0.03, 0.047, 0.05, 0, -0.03, S.Boot],
        [-0.08, 0.05, 0.04, 0, -0.04, S.Boot],
        [-0.13, 0.049, 0.031, side * 0.004, -0.049, S.Boot],
        [-0.17, 0.042, 0.024, side * 0.008, -0.056, S.Boot],
        [-0.196, 0.029, 0.019, side * 0.01, -0.061, S.Boot],
        [-0.212, 0.012, 0.01, side * 0.011, -0.067, S.Boot],
      ],
      12, 'z', ankle, rigid(foot), 2.6,
    );
    b.loft(
      [
        [0.05, 0.03, 0.007, 0, -0.073, S.Sole],
        [0.04, 0.04, 0.008, 0, -0.073, S.Sole],
        [-0.06, 0.052, 0.008, 0, -0.073, S.Sole],
        [-0.15, 0.048, 0.008, side * 0.006, -0.073, S.Sole],
        [-0.2, 0.03, 0.008, side * 0.01, -0.073, S.Sole],
        [-0.214, 0.012, 0.006, side * 0.011, -0.073, S.Sole],
      ],
      10, 'z', ankle, rigid(foot), 4,
    );

    // Arms: sleeve with trim cuff over the deltoid, bare arm, forearm, mitt hand with a thumb.
    const sh = bindPos(L ? B.ArmL : B.ArmR);
    const el = bindPos(L ? B.ForeL : B.ForeR);
    const wr = bindPos(L ? B.HandL : B.HandR);
    const arm = L ? B.ArmL : B.ArmR;
    const fore = L ? B.ForeL : B.ForeR;
    const hand = L ? B.HandL : B.HandR;
    b.loft(
      [
        [0.045, 0.012, 0.012, -side * 0.02, 0, S.Shirt],
        [0.036, 0.04, 0.045, -side * 0.012, 0, S.Shirt],
        [0.012, 0.06, 0.062, -side * 0.002, 0, S.Shirt],
        [-0.03, 0.065, 0.065, side * 0.003, 0, S.Shirt],
        [-0.1, 0.063, 0.062, side * 0.004, 0, S.Shirt],
        [-0.101, 0.063, 0.062, side * 0.004, 0, S.Trim],
        [-0.128, 0.061, 0.06, side * 0.004, 0, S.Trim],
        [-0.13, 0.05, 0.049, side * 0.004, 0, S.ShirtIn],
      ],
      12, 'y', sh, rigid(arm), 2, false,
    );
    b.loft(
      [
        [-0.08, 0.052, 0.052, side * 0.002, 0, S.Skin],
        [-0.15, 0.05, 0.054, side * 0.002, -0.005, S.Skin],
        [-0.22, 0.044, 0.046, 0, 0, S.Skin],
        [-0.27, 0.038, 0.04, 0, 0.002, S.Skin],
        [-0.29, 0.029, 0.03, 0, 0.004, S.Skin],
        [-0.302, 0.012, 0.012, 0, 0.004, S.Skin],
      ],
      10, 'y', sh, rigid(arm),
    );
    b.loft(
      [
        [0.026, 0.014, 0.014, 0, 0.006, S.Skin],
        [0.01, 0.036, 0.038, 0, 0.004, S.Skin],
        [-0.045, 0.044, 0.042, 0, -0.002, S.Skin],
        [-0.12, 0.037, 0.033, 0, 0, S.Skin],
        [-0.2, 0.03, 0.026, 0, 0, S.Skin],
        [-0.24, 0.026, 0.022, 0, 0, S.Skin],
        [-0.256, 0.014, 0.012, 0, 0, S.Skin],
      ],
      10, 'y', el, rigid(fore),
    );
    b.loft(
      [
        [0.012, 0.018, 0.022, 0, 0, S.Skin],
        [-0.02, 0.023, 0.034, 0, -0.002, S.Skin],
        [-0.055, 0.024, 0.04, side * 0.002, 0, S.Skin],
        [-0.09, 0.022, 0.037, side * 0.003, 0.003, S.Skin],
        [-0.115, 0.018, 0.03, side * 0.004, 0.006, S.Skin],
        [-0.13, 0.012, 0.018, side * 0.004, 0.008, S.Skin],
        [-0.137, 0.005, 0.007, side * 0.004, 0.008, S.Skin],
      ],
      8, 'y', wr, rigid(hand),
    );
    const thumb = new THREE.SphereGeometry(1, 6, 4).applyMatrix4(
      new THREE.Matrix4().compose(
        V(wr.x - side * 0.014, wr.y - 0.045, wr.z - 0.03),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, side * 0.25)),
        V(0.013, 0.026, 0.014),
      ),
    );
    b.add(thumb, S.Skin, rigid(hand));

  }

  // Neck and head (crown rings follow the hair ellipsoid so every style sits flush).
  b.loft(
    [
      [1.47, 0.058, 0.06, 0, 0.012, S.Skin],
      [1.56, 0.051, 0.054, 0, 0.012, S.Skin],
      [1.61, 0.048, 0.05, 0, 0.016, S.Skin],
    ],
    12, 'y', O, blendY(B.Chest, B.Neck, 1.49, 1.53),
  );
  const head = headGeometry();
  b.add(head.g, head.slots, rigid(B.Head));
  if (style !== Hair.Bald) b.add(hairCap(style), S.Hair, rigid(B.Head));

  return b.build();
}

const bodies: ({ g: THREE.BufferGeometry; slots: Uint8Array } | undefined)[] = [];
function body(style: Hair) {
  return (bodies[style] ??= buildBody(style));
}

const colorAttrs = new Map<string, THREE.BufferAttribute>();
function colours(style: Hair, slots: Uint8Array, pal: number[]) {
  const key = `${style}:${pal.join(',')}`;
  let a = colorAttrs.get(key);
  if (!a) {
    const lin = pal.map((c) => new THREE.Color(c));
    const arr = new Float32Array(slots.length * 3);
    slots.forEach((s, i) => lin[s].toArray(arr, i * 3));
    a = new THREE.BufferAttribute(arr, 3);
    colorAttrs.set(key, a);
  }
  return a;
}

const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });

const shade = (c: number, k: number) => new THREE.Color(c).multiplyScalar(k).getHex();
const mix = (a: number, b: number, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// Number decals: bent to the shirt's curvature, shared by every figure.
function decal(w: number, cx: number, cy: number, side: number) {
  const g = new THREE.PlaneGeometry(w, w, 8, 4);
  if (side < 0) g.rotateY(Math.PI);
  const p = g.attributes.position;
  const chest = BONES[B.Chest];
  for (let i = 0; i < p.count; i++) {
    const x = cx + p.getX(i);
    const y = cy + p.getY(i);
    p.setXYZ(i, x - chest[1], y - chest[2], torsoZ(x, y, side) + side * 0.004 - chest[3]);
  }
  return g;
}
const backNum = decal(0.23, 0, 1.3, 1);
const frontNum = decal(0.07, 0.08, 1.385, -1);

const numberMats = new Map<string, THREE.MeshStandardMaterial>();
export function numberMat(num: number, ink: string) {
  const key = `${num}${ink}`;
  let m = numberMats.get(key);
  if (!m) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.font = '800 90px Inter, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    // A solid outline, as printed numbers have: it keeps the number legible on stripes and hoops.
    g.lineWidth = 12;
    g.strokeStyle = luma(hex(ink)) > 0.5 ? 'rgba(11,13,16,0.92)' : 'rgba(255,255,255,0.92)';
    g.strokeText(String(num), 64, 70);
    g.fillStyle = ink;
    g.fillText(String(num), 64, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 });
    numberMats.set(key, m);
  }
  return m;
}

// ---------------------------------------------------------------- animation

// Pose channels, blended between locomotion and the kick before being written to bones.
const enum C {
  PelX, PelRx, PelRy, PelRz, ChRx, ChRy, ChRz, HdRx, HdRy,
  HipL, HipLz, KneeL, FootL, HipR, HipRz, KneeR, FootR,
  ShLx, ShLz, ElL, ShRx, ShRz, ElR, N,
}

const KICK_T = 0.5;
// Keyframes (time, value) per channel: a quick backswing, strike, then follow-through with arms out.
const KICK: Partial<Record<C, [number, number][]>> = {
  [C.HipR]: [[0, 0.1], [0.075, -0.6], [0.15, 0.55], [0.3, 1.15], [0.5, 0.2]],
  [C.KneeR]: [[0, -0.3], [0.075, -1.55], [0.15, -0.35], [0.3, -0.25], [0.5, -0.4]],
  [C.FootR]: [[0, 0], [0.075, -0.3], [0.15, -0.65], [0.3, -0.4], [0.5, -0.1]],
  [C.HipRz]: [[0, 0], [0.075, 0.08], [0.2, -0.12], [0.5, 0]],
  [C.HipL]: [[0, 0.1], [0.1, 0.12], [0.3, 0.05], [0.5, 0.1]],
  [C.KneeL]: [[0, -0.2], [0.1, -0.32], [0.3, -0.25], [0.5, -0.2]],
  [C.FootL]: [[0, 0], [0.5, 0]],
  [C.HipLz]: [[0, 0], [0.5, 0]],
  [C.PelRx]: [[0, -0.05], [0.15, -0.02], [0.3, 0.06], [0.5, -0.03]],
  [C.PelRy]: [[0, 0], [0.075, -0.2], [0.2, 0.18], [0.5, 0]],
  [C.PelRz]: [[0, 0], [0.1, 0.05], [0.5, 0]],
  [C.ChRx]: [[0, -0.1], [0.075, -0.02], [0.15, -0.12], [0.3, 0.1], [0.5, -0.05]],
  [C.ChRy]: [[0, 0], [0.075, 0.15], [0.2, -0.22], [0.5, 0]],
  [C.ChRz]: [[0, 0], [0.15, -0.08], [0.5, 0]],
  [C.HdRx]: [[0, -0.2], [0.15, -0.38], [0.3, -0.2], [0.5, -0.05]],
  [C.HdRy]: [[0, 0], [0.5, 0]],
  [C.ShLx]: [[0, 0.1], [0.075, 0.45], [0.2, 0.7], [0.5, 0.15]],
  [C.ShLz]: [[0, -0.2], [0.075, -1.05], [0.2, -0.85], [0.5, -0.2]],
  [C.ElL]: [[0, 0.4], [0.1, 0.5], [0.5, 0.4]],
  [C.ShRx]: [[0, 0], [0.075, -0.3], [0.2, -0.65], [0.5, -0.1]],
  [C.ShRz]: [[0, 0.2], [0.075, 0.55], [0.2, 0.45], [0.5, 0.2]],
  [C.ElR]: [[0, 0.4], [0.1, 0.6], [0.5, 0.4]],
};

function keyAt(keys: [number, number][], t: number) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(Math.PI * u));
    }
  }
  return keys[keys.length - 1][1];
}

/** Vertical reach from hip joint to ground for a leg with the foot flat. */
const reach = (hipPitch: number, knee: number, hipRoll: number) =>
  (THIGH * Math.cos(hipPitch) + SHIN * Math.cos(hipPitch + knee)) * Math.cos(hipRoll) + ANKLE_H;

/** A procedural footballer, facing -z, with a speed-driven run cycle. */
export class Figure {
  root = new THREE.Group();
  private bones: THREE.Bone[] = [];
  private pose = new Float32Array(C.N);
  private phase = 0;
  private clock = 0;
  private kickT = -1;
  private spd = 0;
  private acc = 0;
  private quirk: number;

  constructor(kit: Kit, num: number, seed: number) {
    const r = rng(seed * 2654435761 + 17);
    let roll = r.next() * STYLE_ODDS.reduce((a, b) => a + b, 0);
    let style = 0 as Hair;
    while (roll > STYLE_ODDS[style]) roll -= STYLE_ODDS[style++];
    const skin = r.pick(SKINS);
    let hair = r.pick(HAIRS);
    if (style === Hair.Buzz) hair = mix(hair, skin, 0.35);
    const beard = r.next() < 0.3;
    const trim = rgbDist(kit.shirt, kit.shorts) > 90 ? kit.shorts : hex(kit.ink);
    const band = rgbDist(kit.socks, kit.shorts) > 90 ? kit.shorts : hex(kit.ink);

    const pal: number[] = new Array(SLOTS);
    pal[S.Shirt] = kit.shirt;
    pal[S.ShirtIn] = shade(kit.shirt, 0.45);
    pal[S.Trim] = trim;
    pal[S.Shorts] = kit.shorts;
    pal[S.ShortsIn] = shade(kit.shorts, 0.45);
    pal[S.Sock] = kit.socks;
    pal[S.Band] = band;
    pal[S.Boot] = kit.boots;
    pal[S.Sole] = r.pick(SOLES);
    pal[S.Skin] = skin;
    pal[S.Jaw] = beard ? mix(skin, hair, 0.45) : skin;
    pal[S.Hair] = hair;
    pal[S.Socket] = shade(skin, 0.8);
    pal[S.Brow] = mix(skin, hair, 0.55);

    const base = body(style);
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, base.g.attributes[k]);
    g.setIndex(base.g.index);
    g.setAttribute('color', colours(style, base.slots, pal));

    const mesh = new THREE.SkinnedMesh(g, bodyMat);
    mesh.castShadow = true;
    // Animated limbs never leave this sphere; avoids recomputing bounds from bones each frame.
    mesh.boundingSphere = new THREE.Sphere(V(0, 0.95, 0), 1.35);

    for (const [parent, x, y, z] of BONES) {
      const bone = new THREE.Bone();
      if (parent < 0) {
        bone.position.set(x, y, z);
        mesh.add(bone);
      } else {
        const p = BONES[parent];
        bone.position.set(x - p[1], y - p[2], z - p[3]);
        this.bones[parent].add(bone);
      }
      this.bones.push(bone);
    }
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(this.bones));

    const back = new THREE.Mesh(backNum, numberMat(num, kit.ink));
    const front = new THREE.Mesh(frontNum, numberMat(num, kit.ink));
    this.bones[B.Chest].add(back, front);

    const h = r.range(0.965, 1.035);
    const w = r.range(0.96, 1.05);
    mesh.scale.set(h * w, h, h * w);
    this.root.add(mesh);
    this.bones[B.Head].scale.setScalar(r.range(0.96, 1.06));
    this.quirk = r.next() * 100;
  }

  /** Plays a short striking motion with the right leg. */
  kick() {
    this.kickT = 0;
  }

  animate(dt: number, speed: number) {
    this.clock += dt;
    const prev = this.spd;
    this.spd += (clamp(speed, 0, 9) - this.spd) * (1 - Math.exp(-dt * 9));
    if (dt > 0) this.acc += ((this.spd - prev) / dt - this.acc) * (1 - Math.exp(-dt * 5));
    const v = this.spd;
    const move = smooth(0.12, 1.1, v);
    const walk = 1 - smooth(1.7, 3.2, v);
    const run = smooth(3.4, 6.8, v);
    const freq = lerp(1.25 + 0.11 * v, 0.95 + 0.15 * v, walk);
    this.phase += dt * Math.PI * 2 * freq * Math.max(move, 0.001);

    const P = this.pose;
    const ph = this.phase;
    const t = this.clock + this.quirk;

    // Idle: slow weight shift between legs, breathing, an occasional look around.
    const ws = Math.sin(t * 0.55) * (1 - move);
    const breath = Math.sin(t * (1.7 + v * 0.12));
    P[C.PelX] = 0.016 * ws;
    P[C.PelRz] = -0.03 * ws + 0.03 * Math.sin(ph * 2) * move * walk;
    P[C.PelRx] = -(0.04 + 0.05 * run) * move;
    P[C.PelRy] = -(0.08 + 0.06 * (1 - walk)) * Math.sin(ph) * move;
    P[C.ChRx] = -(0.03 + 0.1 * (1 - walk) + 0.22 * run) * move - clamp(this.acc * 0.03, -0.12, 0.16) + 0.012 * breath;
    P[C.ChRy] = (0.14 + 0.1 * run) * Math.sin(ph) * move;
    P[C.ChRz] = 0.02 * ws;
    P[C.HdRx] = -(P[C.ChRx] + P[C.PelRx]) * 0.8 - 0.06;
    P[C.HdRy] = -(P[C.ChRy] + P[C.PelRy]) * 0.85 + 0.35 * Math.sin(t * 0.29) * Math.sin(t * 0.13) * (1 - move);

    // Thigh: symmetric swing about vertical, plus extra flexion in late swing (knee drive).
    const hipAmp = 0.27 + 0.1 * (1 - walk) + 0.16 * run;
    const drive = 0.04 + 0.12 * (1 - walk) + 0.42 * run;
    const kneeAmp = lerp(lerp(0.95, 0.55, walk), 1.9, run);
    const stanceK = lerp(0.32, 0.1, walk);
    const toe = lerp(0.55, 0.3, walk);
    const armAmp = lerp(0.4, 0.28, walk) + 0.35 * run;
    const elbow = lerp(lerp(1.4, 0.35, walk), 1.55, run);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      const p = ph + i * Math.PI;
      const sp = Math.sin(p);
      const swing = Math.max(0, Math.cos(p + 0.3)) ** 1.4;
      const stance = Math.max(0, -Math.cos(p));
      const loaded = Math.max(0, -side * ws);
      P[i ? C.HipR : C.HipL] = (hipAmp * sp + drive * Math.max(0, Math.cos(p - 0.9)) ** 2) * move + (0.03 + 0.07 * loaded) * (1 - move);
      P[i ? C.HipRz : C.HipLz] = side * 0.03 * (1 - move);
      P[i ? C.KneeR : C.KneeL] = -(0.08 + kneeAmp * swing + stanceK * stance) * move - (0.05 + 0.14 * loaded) * (1 - move);
      P[i ? C.FootR : C.FootL] = -toe * Math.max(0, -sp) * (1 - stance * 0.6) * move;

      // Arms swing with the opposite leg; elbows bend more as the hand comes forward.
      const q = ph + (1 - i) * Math.PI;
      const fwd = Math.sin(q);
      P[i ? C.ShRx : C.ShLx] = (-0.08 + armAmp * fwd) * move + (0.03 + 0.02 * Math.sin(t * 0.9 + i)) * (1 - move);
      P[i ? C.ShRz : C.ShLz] = side * (0.11 + 0.05 * move - 0.1 * Math.max(0, fwd) * run * move) + side * 0.008 * breath;
      P[i ? C.ElR : C.ElL] = (elbow + 0.22 * fwd * (1 - walk)) * move + 0.18 * (1 - move);
    }

    if (this.kickT >= 0) {
      this.kickT += dt;
      const k = this.kickT;
      if (k > KICK_T) this.kickT = -1;
      else {
        const kw = smooth(0, 0.04, k) * (1 - smooth(0.3, KICK_T, k));
        for (const key in KICK) {
          const c = Number(key) as C;
          P[c] = lerp(P[c], keyAt(KICK[c]!, k), kw);
        }
      }
    }
    this.apply();
  }

  private apply() {
    const P = this.pose;
    const b = this.bones;
    const pel = b[B.Pelvis];
    pel.rotation.set(P[C.PelRx], P[C.PelRy], P[C.PelRz], 'YXZ');
    // Plant the lower foot: pelvis height is whichever leg reaches further down.
    const hl = reach(P[C.PelRx] + P[C.HipL], P[C.KneeL], P[C.PelRz] + P[C.HipLz]) + 0.092 * Math.sin(P[C.PelRz]);
    const hr = reach(P[C.PelRx] + P[C.HipR], P[C.KneeR], P[C.PelRz] + P[C.HipRz]) - 0.092 * Math.sin(P[C.PelRz]);
    pel.position.set(P[C.PelX], Math.max(hl, hr) - 0.004, 0);

    b[B.Chest].rotation.set(P[C.ChRx], P[C.ChRy], P[C.ChRz], 'YXZ');
    b[B.Neck].rotation.set(P[C.HdRx] * 0.4, P[C.HdRy] * 0.4, 0);
    b[B.Head].rotation.set(P[C.HdRx] * 0.6, P[C.HdRy] * 0.6, 0, 'YXZ');

    const legs: [B, B, B, C, C, C, C][] = [
      [B.ThighL, B.ShinL, B.FootL, C.HipL, C.HipLz, C.KneeL, C.FootL],
      [B.ThighR, B.ShinR, B.FootR, C.HipR, C.HipRz, C.KneeR, C.FootR],
    ];
    for (const [th, sh, ft, hip, hz, kn, fp] of legs) {
      b[th].rotation.set(P[hip], 0, P[hz]);
      b[sh].rotation.x = P[kn];
      b[ft].rotation.x = P[fp] - (P[C.PelRx] + P[hip] + P[kn]);
    }
    const arms: [B, B, B, C, C, C][] = [
      [B.ArmL, B.ForeL, B.HandL, C.ShLx, C.ShLz, C.ElL],
      [B.ArmR, B.ForeR, B.HandR, C.ShRx, C.ShRz, C.ElR],
    ];
    for (const [a, f, h, sx, sz, el] of arms) {
      b[a].rotation.set(P[sx], 0, P[sz]);
      b[f].rotation.x = P[el];
      b[h].rotation.x = 0.1 + P[el] * 0.22;
    }
  }
}
