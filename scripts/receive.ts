// Underhit passes back: the player gets the ball, then plays it towards his centre-back so that it dies
// well short. When none of theirs is nearer where it stops, our side must get there first in most seeds;
// when one of theirs is clearly nearer, they should win it mostly (we don't fake it). Exits non-zero on FAIL.
import type { Club, MomentKind, MomentSpec } from '../src/shared/types';
import { CATALOGUE } from '../src/shared/moments';
import { buildMoment, runScript } from '../src/engine/scenarios';
import { dist, p } from '../src/engine/math';
import type { Actor, Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const DT = 1 / 120;
const ids: { kind: MomentKind; id?: string }[] = [
  ...(['buildup', 'switch', 'counter'] as const).map((kind) => ({ kind })),
  ...CATALOGUE.filter((d) => !d.legacy).map((d) => ({ kind: d.kind, id: d.id })),
];

/** The ball's roll from now until it stops, as [seconds, where]. */
const rollPath = (m: Match) => {
  const out: [number, { x: number; z: number }][] = [];
  let x = m.ball.pos.x, z = m.ball.pos.z, vx = m.ball.vel.x, vz = m.ball.vel.z;
  for (let s = 0; s <= 8; s += 0.05) {
    out.push([s, p(x, z)]);
    const sp = Math.hypot(vx, vz);
    if (sp < 0.05) break;
    const ns = Math.max(0, sp - 3 * 0.05);
    x += vx * 0.05;
    z += vz * 0.05;
    vx *= ns / sp;
    vz *= ns / sp;
  }
  return out;
};

/** Seconds to cover d metres from speed v0 (negative: moving away), accelerating up to top. */
function timeTo(d: number, v0: number, top: number, accel: number) {
  if (d <= 0) return 0;
  const tUp = (top - v0) / accel;
  const dUp = v0 * tUp + 0.5 * accel * tUp * tUp;
  if (d <= dUp) return (-v0 + Math.sqrt(v0 * v0 + 2 * accel * d)) / accel;
  return tUp + (d - dUp) / top;
}

const tally = { ours: { n: 0, won: 0 }, theirs: { n: 0, won: 0 } };
for (const { kind, id } of ids) {
  for (let i = 0; i < 12; i++) {
    const spec: MomentSpec = { kind, momentId: id, minute: 30, seed: 7300 + i * 7919, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 };
    const mo = buildMoment(spec);
    const m = mo.match;
    let winner: Actor | null = null;
    let played = false;
    let side: 'ours' | 'theirs' | null = null;
    m.onEvent = (e) => {
      if (played && !winner && e.type === 'control' && !e.by.isMe) winner = e.by;
    };
    let steps = 0;
    while (!m.over && !winner && steps++ < 120 * 20) {
      const me = m.me;
      me.wish = p(0, 0);
      me.targetSpeed = 0;
      if (!played && m.ball.owner === me) {
        // Back to the centre-back behind him, struck at a third to two thirds of the weight it needs.
        const cbs = m.actors.filter((a) => a.team === 0 && (a.num === 4 || a.num === 5) && a.pos.x < me.pos.x - 8);
        const cb = cbs.sort((a, b) => dist(a.pos, me.pos) - dist(b.pos, me.pos))[0];
        if (!cb || dist(cb.pos, me.pos) < 15) break;
        m.feedMe = false;
        m.pass(me, cb.pos, false, cb);
        const k = m.rng.range(0.35, 0.65);
        m.ball.vel.x *= k;
        m.ball.vel.z *= k;
        played = true;
        // Who is nearer: the earliest anyone can get to a point on the ball's roll, from how he is
        // already moving, with a margin either way so close races don't count.
        const path = rollPath(m);
        const first = (team: 0 | 1) =>
          Math.min(...m.actors.filter((a) => a.team === team && !a.isMe && !a.isGK).map((a) => {
            for (const [s, at] of path) {
              const d = dist(a.pos, at);
              const toward = d > 0 ? (a.vel.x * (at.x - a.pos.x) + a.vel.z * (at.z - a.pos.z)) / d : 0;
              if (timeTo(d - 0.8, toward, a.sprint, a.accel) <= s) return s;
            }
            const [s, at] = path[path.length - 1];
            return s + dist(a.pos, at) / a.sprint;
          }));
        const us = first(0);
        const them = first(1);
        side = us + 0.5 < them ? 'ours' : them + 0.8 < us ? 'theirs' : null;
      }
      m.step(DT);
      if (!played) runScript(mo);
    }
    if (!side) continue;
    tally[side].n++;
    const w = winner as Actor | null;
    if (side === 'ours' ? w?.team === 0 : w?.team === 1) tally[side].won++;
  }
}

const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
console.log(
  `underhit passes back: nearer to us ${tally.ours.won}/${tally.ours.n} won by us (${pct(tally.ours.won, tally.ours.n).toFixed(0)}%), ` +
    `clearly nearer to them ${tally.theirs.won}/${tally.theirs.n} won by them (${pct(tally.theirs.won, tally.theirs.n).toFixed(0)}%)`,
);
const fails: string[] = [];
if (tally.ours.n < 50 || pct(tally.ours.won, tally.ours.n) < 80) fails.push(`our side reached only ${tally.ours.won}/${tally.ours.n} underhit passes it was nearer to (min 50 cases, 80%)`);
if (tally.theirs.n < 10 || pct(tally.theirs.won, tally.theirs.n) < 60) fails.push(`they won only ${tally.theirs.won}/${tally.theirs.n} balls they were clearly nearer to (min 10 cases, 60%)`);
if (fails.length) {
  console.error('FAIL receive\n' + fails.join('\n'));
  process.exit(1);
}
