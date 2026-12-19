// Moment replays: the live moment is sampled at a fixed rate and played back later from a
// bird's-eye camera. Recordings live in memory only (a few hundred KB each), so they last until
// the page is reloaded.
import type { Kit } from './figure';
import type { Match } from './sim';

/** Sim seconds between samples. */
export const REC_DT = 1 / 20;
/** Values per actor in a frame: x, z, yaw, speed, celebrating. */
const PER = 5;
/** Recordings kept; the oldest go first. */
const KEEP = 60;

export interface Recording {
  id: number;
  label: string;
  minute: number;
  actors: { kit: Kit; num: number; isMe: boolean; isGK: boolean }[];
  /** First squad slot (player models are assigned (i + rot) % squad size, as in the live moment). */
  rot: number;
  /** Per frame: actors (PER each), then ball x, y, z, then where the player was looking (yaw, pitch). */
  frames: Float32Array[];
  /** Per frame: indices of actors who kicked since the previous frame. */
  kicks: number[][];
  /** How it went, for the clip's captions. */
  info?: { player: string; delta: number; outcome: 'success' | 'neutral' | 'fail'; goal: boolean; club: string };
}

const store = new Map<number, Recording>();
let nextId = 1;

export class Recorder {
  private acc = 0;
  private pending: number[] = [];
  readonly rec: Recording;

  constructor(m: Match, kits: Kit[], rot: number, minute: number) {
    this.rec = {
      id: nextId++,
      label: '',
      minute,
      actors: m.actors.map((a, i) => ({ kit: kits[i], num: a.num, isMe: a.isMe, isGK: a.isGK })),
      rot,
      frames: [],
      kicks: [],
    };
    this.sample(m, 0, 0);
  }

  /** Call after every sim step; `kicked` are actors whose kick flag was set this step. */
  step(m: Match, dt: number, look: number, pitch: number) {
    m.actors.forEach((a, i) => {
      if (a.kicked && !this.pending.includes(i)) this.pending.push(i);
    });
    this.acc += dt;
    if (this.acc < REC_DT) return;
    this.acc -= REC_DT;
    this.sample(m, look, pitch);
  }

  private sample(m: Match, look: number, pitch: number) {
    const n = m.actors.length;
    const f = new Float32Array(n * PER + 5);
    m.actors.forEach((a, i) => {
      const o = i * PER;
      f[o] = a.pos.x;
      f[o + 1] = a.pos.z;
      f[o + 2] = a.yaw;
      f[o + 3] = Math.hypot(a.vel.x, a.vel.z);
      f[o + 4] = a.celebrating ? 1 : 0;
    });
    f[n * PER] = m.ball.pos.x;
    f[n * PER + 1] = m.ball.pos.y;
    f[n * PER + 2] = m.ball.pos.z;
    f[n * PER + 3] = look;
    f[n * PER + 4] = pitch;
    this.rec.frames.push(f);
    this.rec.kicks.push(this.pending);
    this.pending = [];
  }

  /** Keep the recording; returns its id. */
  save(label: string, info: Recording['info']): number {
    this.rec.label = label;
    this.rec.info = info;
    store.set(this.rec.id, this.rec);
    for (const id of store.keys()) {
      if (store.size <= KEEP) break;
      store.delete(id);
    }
    return this.rec.id;
  }
}

export const recording = (id: number | undefined) => (id === undefined ? undefined : store.get(id));

/** Actor i at frame f: x, z, yaw, speed, celebrating. */
export function actorAt(r: Recording, f: number, i: number) {
  const fr = r.frames[f];
  const o = i * PER;
  return { x: fr[o], z: fr[o + 1], yaw: fr[o + 2], speed: fr[o + 3], celebrating: fr[o + 4] > 0 };
}

export function ballAt(r: Recording, f: number) {
  const fr = r.frames[f];
  const o = r.actors.length * PER;
  return { x: fr[o], y: fr[o + 1], z: fr[o + 2], look: fr[o + 3], pitch: fr[o + 4] };
}
