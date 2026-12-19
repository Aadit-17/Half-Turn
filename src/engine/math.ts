// Ground-plane helpers. The pitch runs along x (we attack +x), width along z, y is up.
// Yaw follows three.js: yaw 0 faces -z, and dirOf/yawTo are inverses of each other.

export interface P {
  x: number;
  z: number;
}

/** Waypoints as [time, x, z]; positions are linearly interpolated between them. */
export type Path = [number, number, number][];

export const p = (x: number, z: number): P => ({ x, z });

export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);

export const lerpP = (a: P, b: P, u: number): P => ({
  x: a.x + (b.x - a.x) * u,
  z: a.z + (b.z - a.z) * u,
});

export const add = (a: P, dx: number, dz: number): P => ({ x: a.x + dx, z: a.z + dz });

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const yawTo = (from: P, to: P) => Math.atan2(-(to.x - from.x), -(to.z - from.z));

export const dirOf = (yaw: number): P => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });

/** Signed smallest difference a - b, in [-PI, PI]. */
export function angDiff(a: number, b: number) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function pathAt(path: Path, t: number): P {
  if (t <= path[0][0]) return p(path[0][1], path[0][2]);
  for (let i = 1; i < path.length; i++) {
    const [t1, x1, z1] = path[i];
    if (t <= t1) {
      const [t0, x0, z0] = path[i - 1];
      const u = (t - t0) / (t1 - t0);
      return p(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u);
    }
  }
  const last = path[path.length - 1];
  return p(last[1], last[2]);
}
