// Real footballers: MPFB bodies (tools/build_player.py) animated with Quaternius' Universal Animation
// Library. The library's skeleton has the same bone names as ours but rests in a T-pose while ours rest
// in an A-pose, so each clip is retargeted per body by matching bone directions at rest.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { KitPattern } from '../shared/types';
import { type Kit, Figure, numberMat } from './figure';
import { clamp } from './math';

export const SQUAD_SIZE = 22;
const CLIPS = { idle: 'Idle_Loop', walk: 'Walk_Loop', jog: 'Jog_Fwd_Loop', sprint: 'Sprint_Loop' } as const;
const CELEBRATE_CLIP = 'Dance_Loop';
type Gait = keyof typeof CLIPS;
/** Speed (m/s) each locomotion clip looks right at; the blend runs between these anchors. */
const GAIT_SPEED: Record<Gait, number> = { idle: 0, walk: 1.5, jog: 3.6, sprint: 6.8 };
const FPS = 30;

export interface PlayerView {
  root: THREE.Object3D;
  kick(): void;
  animate(dt: number, speed: number): void;
  /** Keeper dive towards world z direction dz (+1 / -1). */
  dive?(dz: number): void;
  /** Celebrating a goal: plays the celebration once he has stopped running. */
  celebrate?(on: boolean): void;
}

interface Template {
  scene: THREE.Object3D;
  clips: Record<Gait, THREE.AnimationClip>;
  celebrate: THREE.AnimationClip;
}

let templates: Template[] = [];
let ready = false;

const key = (n: string) => n.toLowerCase();
const SKIP = (n: string) => n === 'root' || n.includes('leaf');

function bonesOf(root: THREE.Object3D) {
  const out = new Map<string, THREE.Bone>();
  root.traverse((o) => {
    if ((o as THREE.Bone).isBone && !SKIP(key(o.name))) out.set(key(o.name), o as THREE.Bone);
  });
  return out;
}

/** The child that gives a bone its direction (the next joint along the limb). */
function leadChild(b: THREE.Bone, mapped: Map<string, THREE.Bone>) {
  const kids = b.children.filter((c) => (c as THREE.Bone).isBone && mapped.has(key(c.name))) as THREE.Bone[];
  const prefer = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'lowerarm', 'hand', 'middle_01', 'calf', 'foot', 'ball'];
  for (const p of prefer) {
    const k = kids.find((c) => key(c.name).startsWith(p));
    if (k) return k;
  }
  return kids[0] ?? null;
}

/** Bakes one source clip onto the target skeleton, world-rotation deltas from a direction-matched rest. */
const TORSO = new Set(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head']);

function retarget(src: THREE.Object3D, clip: THREE.AnimationClip, tgt: THREE.Object3D): THREE.AnimationClip {
  const sb = bonesOf(src);
  const tb = bonesOf(tgt);
  src.updateMatrixWorld(true);
  tgt.updateMatrixWorld(true);
  const wq = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());
  const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

  const names = [...tb.keys()].filter((n) => sb.has(n));
  const srcRest = new Map(names.map((n) => [n, wq(sb.get(n)!)]));
  // Target reference pose: rest rotated so every bone points the way the source's does at rest.
  const tgtRef = new Map<string, THREE.Quaternion>();
  for (const n of names) {
    const t = tb.get(n)!;
    const s = sb.get(n)!;
    const tc = leadChild(t, tb);
    const sc = tc ? sb.get(key(tc.name)) : null;
    let fix = new THREE.Quaternion();
    // The torso keeps its own rest curve: bending MPFB's spine to the mannequin's, then adding the
    // animation on top, stacked into a swayback (hips out, chest out, lower back hollow).
    if (tc && sc && !TORSO.has(n)) {
      const dt = wp(tc).sub(wp(t)).normalize();
      const ds = wp(sc).sub(wp(s)).normalize();
      fix = new THREE.Quaternion().setFromUnitVectors(dt, ds);
    }
    tgtRef.set(n, fix.multiply(wq(t)));
  }
  // Parents first, so each bone's local rotation can be taken against its parent's new world rotation.
  const order: string[] = [];
  tgt.traverse((o) => {
    const n = key(o.name);
    if (tb.get(n) === o && names.includes(n)) order.push(n);
  });

  const pelvisS = sb.get('pelvis')!;
  const pelvisT = tb.get('pelvis')!;
  const srcPelvisRest = wp(pelvisS);
  const tgtPelvisRest = wp(pelvisT);
  const ratio = tgtPelvisRest.y / srcPelvisRest.y;
  const pelvisParentInv = pelvisT.parent!.matrixWorld.clone().invert();

  const mixer = new THREE.AnimationMixer(src);
  const action = mixer.clipAction(clip);
  action.play();
  const frames = Math.max(2, Math.round(clip.duration * FPS) + 1);
  const times = new Float32Array(frames);
  const quats = new Map(order.map((n) => [n, new Float32Array(frames * 4)]));
  const pos = new Float32Array(frames * 3);
  const world = new Map<string, THREE.Quaternion>();
  const tmp = new THREE.Quaternion();

  for (let f = 0; f < frames; f++) {
    const t = Math.min(clip.duration, f / FPS);
    times[f] = t;
    mixer.setTime(t);
    src.updateMatrixWorld(true);
    world.clear();
    for (const n of order) {
      const delta = wq(sb.get(n)!).multiply(srcRest.get(n)!.clone().invert());
      const w = delta.multiply(tgtRef.get(n)!);
      world.set(n, w);
      const bone = tb.get(n)!;
      const pn = bone.parent ? key(bone.parent.name) : '';
      const parentW = world.get(pn) ?? (bone.parent ? wq(bone.parent) : new THREE.Quaternion());
      tmp.copy(parentW).invert().multiply(w);
      tmp.toArray(quats.get(n)!, f * 4);
    }
    const d = wp(pelvisS).sub(srcPelvisRest).multiplyScalar(ratio);
    const p = tgtPelvisRest.clone().add(d).applyMatrix4(pelvisParentInv);
    p.toArray(pos, f * 3);
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(src);

  const tracks: THREE.KeyframeTrack[] = order.map(
    (n) => new THREE.QuaternionKeyframeTrack(`${tb.get(n)!.name}.quaternion`, Array.from(times), Array.from(quats.get(n)!)),
  );
  tracks.push(new THREE.VectorKeyframeTrack(`${pelvisT.name}.position`, Array.from(times), Array.from(pos)));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

/** Starts loading the squad; the game uses procedural figures until this resolves. */
export const squadReady: Promise<void> = (async () => {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;
  try {
    const anims = await loader.loadAsync(`${base}anims/ual.glb`);
    const src = anims.scene;
    const byName = (n: string) => anims.animations.find((a) => a.name === n)!;
    const files = Array.from({ length: SQUAD_SIZE }, (_, i) => `${base}players/p${String(i + 1).padStart(2, '0')}.glb`);
    templates = await Promise.all(
      files.map(async (f) => {
        const g = await loader.loadAsync(f);
        const scene = g.scene;
        const clips = Object.fromEntries(
          (Object.keys(CLIPS) as Gait[]).map((k) => [k, retarget(src, byName(CLIPS[k]), scene)]),
        ) as Record<Gait, THREE.AnimationClip>;
        return { scene, clips, celebrate: retarget(src, byName(CELEBRATE_CLIP), scene) };
      }),
    );
    ready = true;
  } catch (err) {
    console.warn('Squad models unavailable, keeping procedural players', err);
  }
})();

export const squadLoaded = () => ready;

const PATTERNS: Record<KitPattern, number> = { plain: 0, stripes: 1, hoops: 2, halves: 3, sash: 4, fade: 5, sleeves: 6 };

/** Boots are where players show off: a few loud colours, picked per player. */
const BOOTS = [0x15181d, 0xff4f7b, 0x2de2e6, 0xffe14d, 0xf5f5f2, 0x7b5cff, 0xff8a3d, 0x3ddc84];

const kitMats = new Map<string, THREE.MeshPhysicalMaterial>();
/**
 * Kit cloth with a little sheen. A shirt pattern is drawn from the garment's rest-pose position
 * (metres, y up, x across the chest), so stripes and hoops stay put on the body as it moves.
 */
function kitMat(color: number, rough = 0.55, pattern: KitPattern = 'plain', alt = color) {
  const k = `${color}-${rough}-${pattern}-${alt}`;
  let m = kitMats.get(k);
  if (!m) {
    // Both faces: a sleeve stretched by a big arm swing shows cloth, not a hole through the shirt.
    m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, side: THREE.DoubleSide, sheen: 0.5, sheenRoughness: 0.6, sheenColor: 0xffffff });
    if (pattern !== 'plain') {
      const mode = PATTERNS[pattern];
      const b = new THREE.Color(alt);
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uKitB = { value: b };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKitPos;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKitPos = position;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKitPos;\nuniform vec3 uKitB;')
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
            float f = 0.0;
            vec3 q = vKitPos;
            ${
              {
                1: 'f = step(0.5, fract(q.x * 6.5 + 0.25));',
                2: 'f = step(0.5, fract(q.y * 5.0));',
                3: 'f = step(0.0, q.x);',
                4: 'f = 1.0 - smoothstep(0.065, 0.075, abs(q.x * 0.9 + (q.y - 1.25)));',
                5: 'f = smoothstep(1.4, 0.95, q.y);',
                6: 'f = step(0.21, abs(q.x));',
              }[mode]
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, uKitB, f);`,
          );
      };
      m.customProgramCacheKey = () => `kit-${mode}`;
    }
    kitMats.set(k, m);
  }
  return m;
}

/** One animated footballer cloned from a squad template, dressed in a kit. */
class ModelPlayer implements PlayerView {
  root = new THREE.Group();
  /** Between root and body: tilts the whole player for a dive. */
  private pose = new THREE.Group();
  private mixer: THREE.AnimationMixer;
  private actions: Record<Gait, THREE.AnimationAction>;
  private party: THREE.AnimationAction;
  private partyW = 0;
  private partyOn = false;
  private diveSide = 0;
  private diveT = 0;
  private phase = Math.random();
  private idleT = Math.random() * 3;
  private smooth = 0;
  private kickT = 0;
  private thigh: THREE.Bone | null;
  private calf: THREE.Bone | null;

  constructor(tpl: Template, kit: Kit, num: number, boots = kit.boots) {
    const body = SkeletonUtils.clone(tpl.scene);
    // MPFB faces +z; the game's players face -z.
    body.rotation.y = Math.PI;
    this.root.add(this.pose);
    this.pose.add(body);
    body.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const n = mesh.name.toLowerCase();
      if (n.includes('kit_shirt')) mesh.material = kitMat(kit.shirt, 0.55, kit.pattern, kit.alt);
      else if (n.includes('kit_shorts')) mesh.material = kitMat(kit.shorts);
      else if (n.includes('kit_socks')) mesh.material = kitMat(kit.socks);
      else if (n.includes('shoes')) mesh.material = kitMat(boots, 0.35);
      // Only the body casts a shadow: the kit hugs it, so extra shadow passes add cost, not detail.
      mesh.castShadow = n.endsWith('body') || n.includes('.body');
      // Bounds are taken from the rest pose, padded so a swinging leg isn't culled mid-stride.
      const skinned = mesh as THREE.SkinnedMesh;
      if (skinned.isSkinnedMesh) {
        skinned.computeBoundingSphere();
        skinned.boundingSphere!.radius *= 1.4;
      }
    });
    this.root.updateMatrixWorld(true);
    this.pinNumbers(tpl, body, kit, num);

    this.mixer = new THREE.AnimationMixer(body);
    this.actions = Object.fromEntries(
      (Object.keys(CLIPS) as Gait[]).map((k) => {
        const a = this.mixer.clipAction(tpl.clips[k]);
        a.play();
        a.setEffectiveWeight(k === 'idle' ? 1 : 0);
        a.timeScale = 0;
        return [k, a];
      }),
    ) as Record<Gait, THREE.AnimationAction>;
    this.party = this.mixer.clipAction(tpl.celebrate);
    this.party.play();
    this.party.setEffectiveWeight(0);
    const bones = bonesOf(body);
    this.thigh = bones.get('thigh_r') ?? null;
    this.calf = bones.get('calf_r') ?? null;
  }

  /**
   * Shirt numbers are printed onto the kit: a grid whose every vertex is ray-cast onto the shirt, so
   * the number wraps round the back instead of standing off it as a flat card. The grids depend only
   * on the body, so they are worked out once per template and shared.
   */
  private pinNumbers(tpl: Template, body: THREE.Object3D, kit: Kit, num: number) {
    const shirt = (body.getObjectByName('kit_shirt') ?? findByName(body, 'kit_shirt')) as THREE.Mesh | undefined;
    const spine = bonesOf(body).get('spine_03');
    if (!shirt || !spine) return;
    let grids = decals.get(tpl);
    if (!grids) {
      grids = numberGrids(shirt, spine.getWorldPosition(new THREE.Vector3()));
      decals.set(tpl, grids);
    }
    const mat = numberMat(num, kit.ink);
    for (const geo of grids) {
      // Built in world space with no parent, then handed to the spine bone so it moves with the chest.
      const decal = new THREE.Mesh(geo, mat);
      decal.updateMatrixWorld(true);
      spine.attach(decal);
    }
  }

  kick() {
    this.kickT = 0.5;
  }

  dive(dz: number) {
    // Which way that is for him: his right is local +x, turned by the root's yaw.
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.quaternion);
    this.diveSide = Math.sign(right.z * dz) || 1;
    this.diveT = 0;
  }

  celebrate(on: boolean) {
    this.partyOn = on;
  }

  animate(dt: number, speed: number) {
    this.smooth += (speed - this.smooth) * Math.min(1, dt * 8);
    const s = this.smooth;
    // Weights between the two gaits either side of the current speed.
    const gaits: Gait[] = ['idle', 'walk', 'jog', 'sprint'];
    const w: Record<Gait, number> = { idle: 0, walk: 0, jog: 0, sprint: 0 };
    let i = 0;
    while (i < gaits.length - 1 && s > GAIT_SPEED[gaits[i + 1]]) i++;
    if (i === gaits.length - 1) w.sprint = 1;
    else {
      const a = gaits[i];
      const b = gaits[i + 1];
      const u = clamp((s - GAIT_SPEED[a]) / (GAIT_SPEED[b] - GAIT_SPEED[a]), 0, 1);
      w[a] = 1 - u;
      w[b] = u;
    }
    // All moving gaits share one stride phase so the feet stay in step through the blend.
    const moving = gaits.slice(1);
    const stride = moving.reduce((acc, g) => acc + w[g] * GAIT_SPEED[g] * this.actions[g].getClip().duration, 0) / Math.max(1e-3, 1 - w.idle);
    if (s > 0.05) this.phase = (this.phase + (dt * s) / Math.max(0.5, stride)) % 1;
    this.idleT += dt;
    // The celebration takes over once he has stopped running.
    const wantParty = this.partyOn && s < 1.2 ? 1 : 0;
    this.partyW += (wantParty - this.partyW) * Math.min(1, dt * 5);
    this.party.setEffectiveWeight(this.partyW);
    this.party.time = (this.party.time + dt) % this.party.getClip().duration;
    for (const g of gaits) {
      const a = this.actions[g];
      a.setEffectiveWeight(w[g] * (1 - this.partyW));
      a.time = g === 'idle' ? this.idleT % a.getClip().duration : this.phase * a.getClip().duration;
    }
    this.mixer.update(0);
    this.applyKick(dt);
    this.applyDive(dt);
  }

  /** A full-length sideways dive: roll the whole body over and drop it towards the grass. */
  private applyDive(dt: number) {
    if (!this.diveSide) return;
    this.diveT += dt;
    const u = Math.min(1, this.diveT / 0.35);
    const ease = 1 - (1 - u) ** 3;
    this.pose.rotation.z = -this.diveSide * 1.25 * ease;
    this.pose.position.set(this.diveSide * 0.35 * ease, -0.45 * ease + Math.sin(u * Math.PI) * 0.25, 0);
  }

  /** Strike on top of whatever the legs are doing: wind-up, swing through, follow-through. */
  private applyKick(dt: number) {
    if (this.kickT <= 0 || !this.thigh || !this.calf) return;
    this.kickT = Math.max(0, this.kickT - dt);
    const u = 1 - this.kickT / 0.5;
    const hip = u < 0.3 ? -0.7 * (u / 0.3) : u < 0.6 ? -0.7 + 2.1 * ((u - 0.3) / 0.3) : 1.4 * (1 - (u - 0.6) / 0.4);
    const knee = u < 0.3 ? 1.3 * (u / 0.3) : u < 0.55 ? 1.3 * (1 - (u - 0.3) / 0.25) : 0;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(new THREE.Quaternion()));
    rotateWorld(this.thigh, right, -hip);
    rotateWorld(this.calf, right, knee);
  }
}

function findByName(root: THREE.Object3D, name: string) {
  let found: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (!found && o.name.toLowerCase().includes(name)) found = o;
  });
  return found as THREE.Object3D | null;
}

const _q = new THREE.Quaternion();
const _p = new THREE.Quaternion();
/** Rotates a bone about a world-space axis, keeping the rest of its animated pose. */
function rotateWorld(bone: THREE.Bone, axis: THREE.Vector3, angle: number) {
  bone.updateWorldMatrix(true, false);
  const world = bone.getWorldQuaternion(new THREE.Quaternion());
  _q.setFromAxisAngle(axis, angle).multiply(world);
  bone.parent!.getWorldQuaternion(_p);
  bone.quaternion.copy(_p.invert().multiply(_q));
}

/** A squad model if the squad has loaded, otherwise the procedural figure. */
const decals = new WeakMap<Template, THREE.BufferGeometry[]>();

/**
 * The back and front number grids for one body, conformed to its shirt in the rest pose. Rays are
 * cast at a plain mesh of just the shirt's chest band: casting at the skinned shirt itself skins
 * every vertex per ray and stalled moment loads by seconds.
 */
function numberGrids(shirt: THREE.Mesh, sp: THREE.Vector3): THREE.BufferGeometry[] {
  shirt.updateMatrixWorld(true);
  const src = shirt.geometry;
  const pos = src.attributes.position as THREE.BufferAttribute;
  const idx = src.index;
  const tri = (i: number) => (idx ? idx.getX(i) : i);
  const world = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(shirt.matrixWorld);
  const band: number[] = [];
  const count = idx ? idx.count : pos.count;
  for (let i = 0; i < count; i += 3) {
    const a = world(tri(i));
    const b = world(tri(i + 1));
    const c = world(tri(i + 2));
    if (Math.abs((a.y + b.y + c.y) / 3 - sp.y) < 0.35) band.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  }
  const proxyGeo = new THREE.BufferGeometry();
  proxyGeo.setAttribute('position', new THREE.Float32BufferAttribute(band, 3));
  const proxy = new THREE.Mesh(proxyGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  proxy.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const from = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const grids: THREE.BufferGeometry[] = [];
  // Body faces -z in world after the wrapper's turn: back is +z. Front numbers are mirrored in x,
  // which also reverses the winding so the front face points outward.
  for (const [dirZ, dx, dy, size] of [
    [1, 0, 0.05, 0.24],
    [-1, 0.07, 0.05, 0.1],
  ]) {
    const geo = new THREE.PlaneGeometry(size, size, 8, 8);
    const gp = geo.attributes.position as THREE.BufferAttribute;
    dir.set(0, 0, -dirZ);
    let ok = true;
    for (let i = 0; i < gp.count && ok; i++) {
      const x = sp.x + dx + gp.getX(i) * dirZ;
      const y = sp.y + dy + gp.getY(i);
      ray.set(from.set(x, y, sp.z + dirZ * 1.5), dir);
      const hit = ray.intersectObject(proxy, false)[0];
      // Clear of the fabric: the shirt bulges as the back flexes, and the number is rigid on the spine.
      if (hit) gp.setXYZ(i, x, y, hit.point.z + dirZ * 0.016);
      else ok = false;
    }
    if (!ok) continue;
    geo.computeVertexNormals();
    grids.push(geo);
  }
  proxyGeo.dispose();
  return grids;
}

export function createPlayer(kit: Kit, num: number, slot: number): PlayerView {
  if (!ready || !templates.length) return new Figure(kit, num, slot * 7 + num * 3);
  // Keepers keep plain boots; outfield players get their own colour.
  return new ModelPlayer(templates[slot % templates.length], kit, num, kit.pattern === undefined && kit.alt === undefined ? kit.boots : BOOTS[(slot * 5 + num) % BOOTS.length]);
}
