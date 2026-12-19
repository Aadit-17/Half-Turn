import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rng } from './rng';

const PITCH_L = 105;
const PITCH_W = 68;
const PX = 20; // canvas pixels per metre

// Seating bowl: a rounded rectangle front line (half-extents A x BZ, corner radius R), swept outward.
const A = 61;
const BZ = 42;
const R = 16;
// Advertising boards: 5m off the lines, chamfered at the corners, open on +z for the dugouts.
const BX = PITCH_L / 2 + 5;
const BW = PITCH_W / 2 + 5;
const HOME = 0x0f5b3a;

export function buildWorld(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.fog = new THREE.Fog(0xd3e2ec, 170, 560);
  scene.add(sky());

  scene.add(new THREE.HemisphereLight(0xe4f2ff, 0x34502c, 1.05));
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.5);
  sun.position.set(35, 65, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera;
  s.left = s.bottom = -60;
  s.right = s.top = 60;
  s.far = 220;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  ground(scene);

  const tex = new THREE.CanvasTexture(pitchCanvas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(PITCH_L + 6, PITCH_W + 6),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.receiveShadow = true;
  scene.add(pitch);

  for (const side of [-1, 1]) scene.add(goal(side));
  stadium(scene, renderer);
}

function sky() {
  const g = new THREE.SphereGeometry(450, 32, 16);
  const colors: number[] = [];
  const top = new THREE.Color(0x3f82d4);
  const horizon = new THREE.Color(0xdce9f2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const c = horizon.clone().lerp(top, Math.max(0, pos.getY(i) / 450) ** 0.55);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

/** Darker run-off grass out to the boards, then a synthetic apron up to the stands. */
function ground(scene: THREE.Scene) {
  const layer = (w: number, h: number, color: number, y: number, offset: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.receiveShadow = true;
    scene.add(m);
  };
  layer(300, 220, 0x3c4a40, -0.06, 4);
  layer(BX * 2 + 3, BW * 2 + 3, 0x2f6a2b, -0.03, 2);
}

/** Mowing stripes and line markings, drawn 3m beyond the touchlines on every side. */
function pitchCanvas() {
  const W = (PITCH_L + 6) * PX;
  const H = (PITCH_W + 6) * PX;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const X = (x: number) => (x + PITCH_L / 2 + 3) * PX;
  const Z = (z: number) => (z + PITCH_W / 2 + 3) * PX;

  const bands = 14;
  for (let i = 0; i < bands; i++) {
    g.fillStyle = i % 2 ? '#3d8a37' : '#469a3f';
    g.fillRect(X(-PITCH_L / 2 + (i * PITCH_L) / bands), 0, (PITCH_L / bands) * PX + 1, H);
  }
  g.fillStyle = '#3a8434';
  g.fillRect(0, 0, W, 3 * PX);
  g.fillRect(0, H - 3 * PX, W, 3 * PX);
  g.fillRect(0, 0, 3 * PX, H);
  g.fillRect(W - 3 * PX, 0, 3 * PX, H);

  g.strokeStyle = 'rgba(255,255,255,0.92)';
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.lineWidth = 0.12 * PX;
  const rect = (x0: number, z0: number, x1: number, z1: number) => g.strokeRect(X(x0), Z(z0), (x1 - x0) * PX, (z1 - z0) * PX);
  const arc = (x: number, z: number, r: number, a0 = 0, a1 = Math.PI * 2) => {
    g.beginPath();
    g.arc(X(x), Z(z), r * PX, a0, a1);
    g.stroke();
  };
  const spot = (x: number, z: number) => {
    g.beginPath();
    g.arc(X(x), Z(z), 0.2 * PX, 0, Math.PI * 2);
    g.fill();
  };

  rect(-PITCH_L / 2, -PITCH_W / 2, PITCH_L / 2, PITCH_W / 2);
  g.beginPath();
  g.moveTo(X(0), Z(-PITCH_W / 2));
  g.lineTo(X(0), Z(PITCH_W / 2));
  g.stroke();
  arc(0, 0, 9.15);
  spot(0, 0);
  for (const s of [-1, 1]) {
    const gx = (s * PITCH_L) / 2;
    rect(Math.min(gx, gx - s * 16.5), -20.16, Math.max(gx, gx - s * 16.5), 20.16);
    rect(Math.min(gx, gx - s * 5.5), -9.16, Math.max(gx, gx - s * 5.5), 9.16);
    spot(gx - s * 11, 0);
    const a = Math.acos(5.5 / 9.15);
    if (s < 0) arc(gx + 11, 0, 9.15, -a, a);
    else arc(gx - 11, 0, 9.15, Math.PI - a, Math.PI + a);
    for (const zs of [-1, 1]) arc(gx, (zs * PITCH_W) / 2, 1, 0, Math.PI * 2);
  }
  return c;
}

function goal(side: number) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const post = new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10);
  for (const z of [-3.66, 3.66]) {
    const m = new THREE.Mesh(post, white);
    m.position.set(0, 1.22, z);
    m.castShadow = true;
    g.add(m);
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 10), white);
  bar.rotation.x = Math.PI / 2;
  bar.position.y = 2.44;
  bar.castShadow = true;
  g.add(bar);

  const net = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(7.32, 2.44, 24, 8), net);
  back.rotation.y = Math.PI / 2;
  back.position.set(side * 2, 1.22, 0);
  // Named so the engine can ripple it when a goal goes in.
  back.name = `net-back-${side > 0 ? 'east' : 'west'}`;
  g.add(back);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(2, 7.32, 6, 24), net);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(side, 2.44, 0);
  g.add(roof);

  g.position.x = (side * PITCH_L) / 2;
  return g;
}

// ---------------------------------------------------------------- stadium

const UP = new THREE.Vector3(0, 1, 0);
const SIDE = new THREE.Vector3(1, 0, 0);
const _m = new THREE.Matrix4();
/** A square-section box from a to b, non-indexed and without uvs so it merges with anything. */
function beam(a: THREE.Vector3, b: THREE.Vector3, w: number) {
  const g = new THREE.BoxGeometry(w, w, a.distanceTo(b)).toNonIndexed();
  g.deleteAttribute('uv');
  const dir = new THREE.Vector3().subVectors(b, a).normalize();
  _m.lookAt(a, b, Math.abs(dir.y) > 0.95 ? SIDE : UP);
  _m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  return g.applyMatrix4(_m);
}

interface PathPt {
  x: number;
  z: number;
  nx: number;
  nz: number;
}

/** The bowl's front line, counter-clockwise from +x, with outward normals. Offsetting by d stays a rounded rectangle. */
function bowlPath(perCorner: number) {
  const pts: PathPt[] = [];
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  corners.forEach(([sx, sz], k) => {
    const cx = sx * (A - R);
    const cz = sz * (BZ - R);
    for (let i = 0; i <= perCorner; i++) {
      const a = ((k + i / perCorner) * Math.PI) / 2;
      pts.push({ x: cx + R * Math.cos(a), z: cz + R * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a) });
    }
  });
  return pts;
}

/** A profile point: distance d out from the front line, height h, colour of the face leading to the next point. */
type Prof = [d: number, h: number, color: number];

/** Sweeps a 2D profile around the bowl path into one vertex-coloured mesh. Normals are flat
 *  across the profile and smooth around the bowl, so the steps read crisply. */
function sweep(profile: Prof[], path: PathPt[], shade: (d: number, h: number) => number = () => 1) {
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const P = (p: PathPt, d: number, h: number) => new THREE.Vector3(p.x + p.nx * d, h, p.z + p.nz * d);
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  for (let j = 0; j < profile.length - 1; j++) {
    const [d0, h0, color] = profile[j];
    const [d1, h1] = profile[j + 1];
    const len = Math.hypot(d1 - d0, h1 - h0);
    if (len < 1e-4) continue;
    // In-profile normal facing the pitch side of the segment.
    const nd = -(h1 - h0) / len;
    const nh = (d1 - d0) / len;
    c.set(color);
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      const q = path[(i + 1) % path.length];
      const quad = [P(p, d0, h0), P(q, d0, h0), P(p, d1, h1), P(q, d1, h1)];
      const ns = [p, q, p, q].map((t) => new THREE.Vector3(t.nx * nd, nh, t.nz * nd));
      const ks = [shade(d0, h0), shade(d0, h0), shade(d1, h1), shade(d1, h1)];
      for (const tri of [[0, 1, 2], [2, 1, 3]]) {
        // Keep the winding consistent with the analytic normal so FrontSide culling is correct.
        ab.subVectors(quad[tri[1]], quad[tri[0]]);
        ac.subVectors(quad[tri[2]], quad[tri[0]]);
        if (ab.cross(ac).dot(ns[tri[0]]) < 0) [tri[1], tri[2]] = [tri[2], tri[1]];
        for (const k of tri) {
          pos.push(quad[k].x, quad[k].y, quad[k].z);
          nrm.push(ns[k].x, ns[k].y, ns[k].z);
          col.push(c.r * ks[k], c.g * ks[k], c.b * ks[k]);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** Samples points every `step` metres along the bowl path offset by d, with the outward normal. */
function walk(path: PathPt[], d: number, step: number, phase = 0) {
  const out: { x: number; z: number; nx: number; nz: number; s: number }[] = [];
  let carry = phase;
  let s = 0;
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    const q = path[(i + 1) % path.length];
    const ax = p.x + p.nx * d;
    const az = p.z + p.nz * d;
    const bx = q.x + q.nx * d;
    const bz = q.z + q.nz * d;
    const len = Math.hypot(bx - ax, bz - az);
    let t = carry;
    while (t < len) {
      const u = t / len;
      const nx = p.nx + (q.nx - p.nx) * u;
      const nz = p.nz + (q.nz - p.nz) * u;
      const nl = Math.hypot(nx, nz);
      out.push({ x: ax + (bx - ax) * u, z: az + (bz - az) * u, nx: nx / nl, nz: nz / nl, s: s + t });
      t += step;
    }
    carry = t - len;
    s += len;
  }
  return out;
}

const ROOF_FRONT = 6;
const ROOF_BACK = 31.5;
const roofH = (d: number) => 23.4 + ((d - ROOF_FRONT) / (ROOF_BACK - ROOF_FRONT)) * 2.2;

interface Row {
  d: number;
  h: number;
}

/** Two tiers of raked rows with a concourse between them; returns the profile and the seat rows. */
function bowlProfile() {
  const CONCRETE = 0xa3a59f;
  const SEAT = 0x14583a;
  const SEAT_UP = 0x0f4a31;
  const prof: Prof[] = [];
  const rows: Row[] = [];
  let d = 0;
  let h = -0.1;
  prof.push([d, h, 0x123b29]);
  h = 1.25;
  prof.push([d, h, 0x8d918c]);
  d = 0.9;
  for (let r = 0; r < 18; r++) {
    prof.push([d, h, CONCRETE]);
    h += 0.38 + r * 0.009;
    prof.push([d, h, r % 9 === 8 ? 0x8d918c : SEAT]);
    rows.push({ d: d + 0.42, h });
    d += 0.8;
  }
  prof.push([d, h, 0x7c807b]);
  d += 2.2;
  const fasciaBase = h;
  prof.push([d, h, 0x1a1e22]);
  h += 2.4;
  prof.push([d, h, 0x8d918c]);
  d += 0.5;
  const fasciaD = d - 0.5;
  for (let r = 0; r < 14; r++) {
    prof.push([d, h, CONCRETE]);
    h += 0.56 + r * 0.012;
    prof.push([d, h, SEAT_UP]);
    rows.push({ d: d + 0.42, h });
    d += 0.82;
  }
  prof.push([d, h, 0x7c807b]);
  d += 1;
  prof.push([d, h, 0x2a2e33]);
  prof.push([d, roofH(d) - 0.2, 0x2a2e33]);
  return { prof, rows, fasciaD, fasciaBase };
}

/** Fake roof occlusion: seats deep under the canopy are darker than the sunlit front rows. */
const roofShade = (d: number, h: number) => {
  const under = THREE.MathUtils.smoothstep(d, ROOF_FRONT - 2, ROOF_BACK);
  const lift = THREE.MathUtils.smoothstep(h, 0, 22);
  return 1 - 0.45 * under * (0.6 + 0.4 * lift);
};

function stadium(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const path = bowlPath(14);
  const { prof, rows, fasciaD, fasciaBase } = bowlProfile();
  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

  const bowl = new THREE.Mesh(sweep(prof, path, roofShade), solid);
  bowl.receiveShadow = true;
  scene.add(bowl);

  // Roof: white fascia, pale soffit seen from the pitch, darker sheeting on top.
  const roofProf: Prof[] = [
    [ROOF_FRONT, roofH(ROOF_FRONT), 0xeef0f2],
    [ROOF_FRONT, roofH(ROOF_FRONT) + 1.3, 0x5f6770],
    [ROOF_BACK, roofH(ROOF_BACK) + 0.9, 0x4a5058],
    [ROOF_BACK, roofH(ROOF_BACK), 0xdfe4ea],
    [ROOF_FRONT, roofH(ROOF_FRONT), 0],
  ];
  const roof = new THREE.Mesh(sweep(roofProf, path), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0x3a3f46 }));
  roof.castShadow = true;
  scene.add(roof);

  const lightStrip = new THREE.Mesh(
    sweep([[ROOF_FRONT + 0.9, roofH(ROOF_FRONT + 0.9) - 0.02, 0xffffff], [ROOF_FRONT + 0.3, roofH(ROOF_FRONT + 0.3) - 0.02, 0]], path),
    new THREE.MeshBasicMaterial({ color: 0xfff8ea }),
  );
  scene.add(lightStrip);

  scene.add(steelwork(path));
  scene.add(floodlights());

  const ads = adTexture(renderer);
  scene.add(ribbon(path, fasciaD - 0.03, fasciaBase + 0.55, fasciaBase + 1.85, ads));
  scene.add(boards(ads));
  scene.add(props());
  crowd(scene, path, rows);
}

/** Cantilever trusses above the roof, a ring girder along their tops, and back columns. */
function steelwork(path: PathPt[]) {
  const parts: THREE.BufferGeometry[] = [];
  const bar = (a: THREE.Vector3, b: THREE.Vector3, w: number) => parts.push(beam(a, b, w));
  const top = (d: number) => roofH(ROOF_FRONT) + 1.3 + (d - ROOF_FRONT) * 0.27;
  for (const p of walk(path, ROOF_BACK, 9.5, 4)) {
    const at = (d: number, h: number) => new THREE.Vector3(p.x + p.nx * (d - ROOF_BACK), h, p.z + p.nz * (d - ROOF_BACK));
    const roofTop = (d: number) => roofH(d) + 1.3 - ((d - ROOF_FRONT) / (ROOF_BACK - ROOF_FRONT)) * 0.4;
    bar(at(ROOF_FRONT + 0.5, roofTop(ROOF_FRONT + 0.5)), at(ROOF_BACK, top(ROOF_BACK)), 0.45);
    const n = 6;
    for (let k = 1; k <= n; k++) {
      const d0 = ROOF_FRONT + ((k - 1) / n) * (ROOF_BACK - ROOF_FRONT);
      const d1 = ROOF_FRONT + (k / n) * (ROOF_BACK - ROOF_FRONT);
      bar(at(d1, roofTop(d1)), at(d1, top(d1)), 0.22);
      bar(at(d0, roofTop(d0)), at(d1, top(d1)), 0.16);
    }
    bar(at(ROOF_BACK + 0.4, 0), at(ROOF_BACK + 0.4, top(ROOF_BACK) + 0.4), 0.9);
  }
  const ring = sweep(
    [
      [ROOF_BACK - 0.3, top(ROOF_BACK) - 0.3, 0x000000],
      [ROOF_BACK - 0.3, top(ROOF_BACK) + 0.3, 0x000000],
      [ROOF_BACK + 0.3, top(ROOF_BACK) + 0.3, 0x000000],
      [ROOF_BACK + 0.3, top(ROOF_BACK) - 0.3, 0x000000],
      [ROOF_BACK - 0.3, top(ROOF_BACK) - 0.3, 0x000000],
    ],
    path,
  );
  ring.deleteAttribute('color');
  const merged = mergeGeometries([...parts, ring])!;
  const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: 0xdfe3e7, roughness: 0.55, metalness: 0.3 }));
  mesh.castShadow = true;
  return mesh;
}

/** Four corner pylons with tilted lamp banks aimed at the centre spot. */
function floodlights() {
  const g = new THREE.Group();
  const steel: THREE.BufferGeometry[] = [];
  const lamps: THREE.BufferGeometry[] = [];
  const H = 54;
  const bar = (a: THREE.Vector3, b: THREE.Vector3, w: number) => steel.push(beam(a, b, w));
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const r = R + 38;
    const base = new THREE.Vector3(sx * (A - R + r * Math.SQRT1_2), 0, sz * (BZ - R + r * Math.SQRT1_2));
    const half = (y: number) => 1.8 - (y / H) * 1.2;
    const leg = (y: number, i: number) =>
      new THREE.Vector3(base.x + (i & 1 ? 1 : -1) * half(y), y, base.z + (i & 2 ? 1 : -1) * half(y));
    for (let i = 0; i < 4; i++) bar(leg(0, i), leg(H, i), 0.28);
    const order = [0, 1, 3, 2];
    for (let y = 0; y < H; y += 4.5) {
      for (let k = 0; k < 4; k++) {
        const a = order[k];
        const b = order[(k + 1) % 4];
        bar(leg(y, a), leg(y, b), 0.12);
        bar(leg(y, a), leg(Math.min(H, y + 4.5), b), 0.1);
      }
    }
    // Lamp bank: a frame facing the pitch centre, tilted down.
    const head = new THREE.Group();
    head.position.set(base.x, H + 2.5, base.z);
    head.lookAt(0, 0, 0);
    head.updateMatrixWorld();
    const frame = new THREE.BoxGeometry(10, 6, 0.6).toNonIndexed();
    frame.deleteAttribute('uv');
    steel.push(frame.applyMatrix4(head.matrixWorld));
    const face = new THREE.PlaneGeometry(9.4, 5.4);
    face.translate(0, 0, 0.32);
    lamps.push(face.applyMatrix4(head.matrixWorld));
  }
  const pylon = new THREE.Mesh(mergeGeometries(steel)!, new THREE.MeshStandardMaterial({ color: 0xc9ced3, roughness: 0.6, metalness: 0.3 }));
  g.add(pylon);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = '#2a2f36';
  x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 4; j++) {
      const gr = x.createRadialGradient(16 + i * 32, 16 + j * 32, 2, 16 + i * 32, 16 + j * 32, 14);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(0.6, '#f4f1e6');
      gr.addColorStop(1, '#8a8c86');
      x.fillStyle = gr;
      x.beginPath();
      x.arc(16 + i * 32, 16 + j * 32, 13, 0, Math.PI * 2);
      x.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  g.add(new THREE.Mesh(mergeGeometries(lamps)!, new THREE.MeshBasicMaterial({ map: tex })));
  return g;
}

/** Two alternating LED panels with the game's name; no other branding. */
function adTexture(renderer: THREE.WebGLRenderer) {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 96;
  const g = c.getContext('2d')!;
  const panel = (x0: number, bg: string, fg: string, accent: string) => {
    g.fillStyle = bg;
    g.fillRect(x0, 0, 1024, 96);
    g.fillStyle = accent;
    g.fillRect(x0 + 40, 40, 120, 16);
    g.fillRect(x0 + 864, 40, 120, 16);
    g.fillStyle = fg;
    g.font = '800 62px Inter, "Helvetica Neue", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HALF-TURN', x0 + 512, 51);
  };
  panel(0, '#0f5b3a', '#ffffff', '#f2ede3');
  panel(1024, '#f2ede3', '#0f5b3a', '#0f5b3a');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/** A vertical LED strip around the bowl at offset d, facing the pitch; texture repeats every 25m. */
function ribbon(path: PathPt[], d: number, y0: number, y1: number, map: THREE.Texture) {
  const pts = walk(path, d, 1.5);
  pts.push({ ...pts[0], s: pts[pts.length - 1].s + Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].z - pts[pts.length - 1].z) });
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const period = (y1 - y0) * 21.3;
  pts.forEach((p, i) => {
    pos.push(p.x, y0, p.z, p.x, y1, p.z);
    uv.push(p.s / period, 0, p.s / period, 1);
    if (i > 0) {
      const a = (i - 1) * 2;
      idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xe6e6e6 }));
}

/** Pitch-side LED boards on a chamfered ring, with a gap in front of the dugouts. */
function boards(map: THREE.Texture) {
  const runs: [number, number][][] = [
    [[-18, BW], [-BX + 7, BW], [-BX, BW - 7], [-BX, -BW + 7], [-BX + 7, -BW], [BX - 7, -BW], [BX, -BW + 7], [BX, BW - 7], [BX - 7, BW], [18, BW]],
  ];
  const H = 0.9;
  const T = 0.18;
  const face: number[] = [];
  const faceUv: number[] = [];
  const back: THREE.BufferGeometry[] = [];
  const period = H * 0.94 * 21.3;
  for (const run of runs) {
    let s = 0;
    for (let i = 0; i < run.length - 1; i++) {
      const [ax, az] = run[i];
      const [bx, bz] = run[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const u0 = s / period;
      const u1 = (s + len) / period;
      face.push(ax, 0.04, az, bx, 0.04, bz, ax, H, az, ax, H, az, bx, 0.04, bz, bx, H, bz);
      faceUv.push(u0, 0, u1, 0, u0, 1, u0, 1, u1, 0, u1, 1);
      s += len;
      // Housing behind the screen: outward along the segment's normal (away from the centre).
      const box = new THREE.BoxGeometry(len, H + 0.04, T).toNonIndexed();
      box.deleteAttribute('uv');
      const ang = Math.atan2(bz - az, bx - ax);
      const nx = Math.sin(ang);
      const nz = -Math.cos(ang);
      const out = nx * (ax + bx) + nz * (az + bz) > 0 ? 1 : -1;
      box.rotateY(-ang);
      box.translate((ax + bx) / 2 + out * nx * (T / 2 + 0.01), H / 2, (az + bz) / 2 + out * nz * (T / 2 + 0.01));
      back.push(box);
    }
  }
  const g = new THREE.Group();
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(face, 3));
  fg.setAttribute('uv', new THREE.Float32BufferAttribute(faceUv, 2));
  g.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xf0f0f0 })));
  const housing = new THREE.Mesh(mergeGeometries(back)!, new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.7 }));
  housing.castShadow = true;
  g.add(housing);
  return g;
}

/** Dugouts, the players' tunnel, fourth official's box and corner flags, merged by material. */
function props() {
  const solid: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: number, list = solid) => {
    const n = g.toNonIndexed();
    n.deleteAttribute('uv');
    const c = new THREE.Color(color);
    const col = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) c.toArray(col, i);
    n.setAttribute('color', new THREE.BufferAttribute(col, 3));
    list.push(n);
  };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    new THREE.BoxGeometry(w, h, d).translate(x, y, z);

  for (const sx of [-1, 1]) {
    const cx = sx * 9.5;
    const z = BW + 0.4;
    add(box(7.4, 0.25, 2.2, cx, 0.125, z + 1.1), 0x2a2f35);
    add(box(7.4, 2.3, 0.15, cx, 1.15, z + 2.2), 0x1d2228);
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 8; i++) {
        add(box(0.55, 0.5, 0.5, cx - 3.1 + i * 0.88, 0.5 + k * 0.35, z + 0.9 + k * 0.75), k ? 0x0d4a30 : HOME);
        add(box(0.55, 0.6, 0.12, cx - 3.1 + i * 0.88, 1.0 + k * 0.35, z + 1.12 + k * 0.75), k ? 0x0d4a30 : HOME);
      }
    }
    const shell = new THREE.CylinderGeometry(1.9, 1.9, 7.4, 20, 1, true, 0, Math.PI);
    shell.rotateZ(Math.PI / 2);
    shell.rotateX(Math.PI);
    shell.scale(1, 1.1, 1.05);
    shell.translate(cx, 0.15, z + 2.1);
    add(shell, 0xb9d4e0, glass);
    add(box(7.5, 0.12, 0.12, cx, 2.2, z + 2.1), 0xd9dde1);
  }
  // Tunnel: a white telescopic canopy out of a dark opening in the front wall.
  const tunnel = new THREE.CylinderGeometry(1.7, 1.7, 4.2, 18, 1, true, 0, Math.PI);
  tunnel.rotateX(Math.PI / 2);
  tunnel.rotateZ(Math.PI / 2);
  tunnel.rotateY(Math.PI / 2);
  tunnel.translate(0, 0.1, BZ - 2.1);
  add(tunnel, 0xeef0f2);
  add(new THREE.PlaneGeometry(3.2, 1.7).rotateY(Math.PI).translate(0, 0.85, BZ - 0.02), 0x07090b);
  add(box(1.6, 1.1, 1.0, 0, 0.55, BW + 1), 0x2a2f35);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6).translate((sx * PITCH_L) / 2, 0.75, (sz * PITCH_W) / 2), 0xf4f4f4);
      add(new THREE.PlaneGeometry(0.4, 0.3).translate((sx * PITCH_L) / 2 + 0.2, 1.33, (sz * PITCH_W) / 2), 0xf2c230);
    }
  }
  const g = new THREE.Group();
  const s = new THREE.Mesh(mergeGeometries(solid)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
  s.castShadow = true;
  s.receiveShadow = true;
  g.add(s);
  g.add(
    new THREE.Mesh(
      mergeGeometries(glass)!,
      new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }),
    ),
  );
  return g;
}

const SKINS = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0x6b3e26, 0xffdbac, 0xd9a066];
const HOME_FANS: [number, number][] = [
  [HOME, 0.42],
  [0xf2ede3, 0.22],
  [0x1c1f24, 0.12],
  [0x0b3d27, 0.08],
  [0x8a9099, 0.06],
  [0x2b3c5e, 0.06],
  [0xc8b27a, 0.04],
];
const AWAY_FANS: [number, number][] = [
  [0xa8322d, 0.55],
  [0x15181d, 0.25],
  [0xf4f4f0, 0.2],
];

function pickWeighted(r: () => number, list: [number, number][]) {
  let x = r();
  for (const [c, w] of list) {
    if ((x -= w) <= 0) return c;
  }
  return list[0][0];
}

/** A seated fan facing -z: torso and head boxes without backs or bottoms (never seen). aPart marks the head. */
function fanGeometry() {
  const pos: number[] = [];
  const part: number[] = [];
  const nrm: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[], p: number) => {
    for (const v of [a, b, c, c, b, d]) {
      pos.push(v[0], v[1], v[2]);
      nrm.push(n[0], n[1], n[2]);
      part.push(p);
    }
  };
  const block = (w: number, y0: number, y1: number, dz: number, zc: number, p: number) => {
    const x0 = -w / 2;
    const x1 = w / 2;
    const z0 = zc - dz / 2;
    const z1 = zc + dz / 2;
    quad([x1, y0, z0], [x0, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], p);
    quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z0], [x1, y1, z1], [0, 1, 0], p);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z0], [x0, y1, z1], [-1, 0, 0], p);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z1], [x1, y1, z0], [1, 0, 0], p);
  };
  block(0.44, 0.38, 0.95, 0.26, 0.02, 0);
  block(0.19, 0.97, 1.2, 0.21, 0.0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

/** Instanced crowd, one InstancedMesh per side so stands behind the camera are culled.
 *  Shirt colour comes from instanceColor, skin from aSkin; a few fans bob in the vertex shader. */
function crowd(scene: THREE.Scene, path: PathPt[], rows: Row[]) {
  const geo = fanGeometry();
  const time = { value: 0 };
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute vec3 aSkin;\nuniform float uTime;')
      .replace('#include <color_vertex>', 'vColor = mix(instanceColor, aSkin, aPart);')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.61;
        float hop = step(0.86, fract(ph * 3.17));
        transformed.y += hop * max(0.0, sin(uTime * 6.5 + ph * 5.0)) * 0.14 + 0.012 * sin(uTime * 1.3 + ph * 9.0);
        transformed.x += 0.03 * sin(uTime * 0.9 + ph * 7.0) * aPart;`,
      );
  };

  const r = rng(90210).next;
  type Fan = { m: THREE.Matrix4; shirt: THREE.Color; skin: THREE.Color };
  const sides: Fan[][] = [[], [], [], []];
  const q = new THREE.Quaternion();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const awayAngle = -Math.PI / 4;
  for (const row of rows) {
    const shade = roofShade(row.d, row.h);
    for (const p of walk(path, row.d, 0.56, r() * 0.5)) {
      if (p.s % 24 < 1.2) continue; // stairway aisles
      if (r() < 0.1) continue; // empty seats
      const ang = Math.atan2(p.z, p.x);
      let da = Math.abs(ang - awayAngle);
      da = Math.min(da, Math.PI * 2 - da);
      const away = da < 0.3;
      if (away && r() < 0.25) continue;
      const shirt = new THREE.Color(pickWeighted(r, away ? AWAY_FANS : HOME_FANS));
      shirt.multiplyScalar(shade * (0.85 + r() * 0.3));
      const skin = new THREE.Color(SKINS[Math.floor(r() * SKINS.length)]).multiplyScalar(shade * (0.9 + r() * 0.15));
      const stand = r() < 0.12 ? 0.35 : 0;
      const s = 0.9 + r() * 0.2;
      q.setFromAxisAngle(yAxis, Math.atan2(p.nx, p.nz) + (r() - 0.5) * 0.35);
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x + (r() - 0.5) * 0.08, row.h + stand, p.z + (r() - 0.5) * 0.08),
        q,
        new THREE.Vector3(s, s * (0.95 + r() * 0.1), s),
      );
      const side = Math.abs(p.x) / A > Math.abs(p.z) / BZ ? (p.x > 0 ? 0 : 1) : p.z > 0 ? 2 : 3;
      sides[side].push({ m, shirt, skin });
    }
  }
  for (const fans of sides) {
    const mesh = new THREE.InstancedMesh(geo, mat, fans.length);
    const skin = new Float32Array(fans.length * 3);
    fans.forEach((f, i) => {
      mesh.setMatrixAt(i, f.m);
      mesh.setColorAt(i, f.shirt);
      f.skin.toArray(skin, i * 3);
    });
    // Each side has its own aSkin, so it gets a geometry wrapper sharing the base buffers.
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'aPart']) g.setAttribute(k, geo.attributes[k]);
    g.setAttribute('aSkin', new THREE.InstancedBufferAttribute(skin, 3));
    mesh.geometry = g;
    mesh.computeBoundingSphere();
    mesh.onBeforeRender = () => {
      time.value = performance.now() / 1000;
    };
    scene.add(mesh);
  }
}
