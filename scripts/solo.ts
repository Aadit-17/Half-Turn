// The player dribbling straight at goal from halfway against a set side (and on a counter), with a bot
// that runs at goal and shoots at ~18 m (closer if he's clear); support for him while he carries it; and long shots (>20 m)
// against a set keeper. Exits non-zero with FAIL when a solo run or a long shot is too easy.
import type { Club, MomentKind, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { type P, dist, p } from '../src/engine/math';
import { type Actor, HALF_L, type Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const DT = 1 / 120;
const N = Number(process.argv[2] ?? 100);
const goal = p(HALF_L, 0);
const spec = (kind: MomentKind, seed: number): MomentSpec => ({ kind, minute: 30, seed, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 });

/** Both sides in shape around the ball at `at`, the player on it, nothing scripted. */
function setPiece(seed: number, at: P): Match {
  const m = buildMoment(spec('buildup', seed)).match;
  m.ball.pos = { x: at.x, y: 0.11, z: at.z };
  for (const a of m.actors) {
    a.run = null;
    a.pressFrom = null;
    a.scripted = false;
    a.holdUntil = 0;
    a.vel = p(0, 0);
    const anc = m.anchor(a, a.team === 0);
    a.pos = p(anc.x + m.rng.range(-1.5, 1.5), anc.z + m.rng.range(-1.5, 1.5));
    if (a.isGK) a.pos = p(a.team === 0 ? -HALF_L + 1.2 : HALF_L - 1.2, at.z * 0.1);
  }
  m.me.pos = p(at.x - 0.6, at.z);
  m.give(m.me);
  m.feedMe = false;
  return m;
}

const offside = (m: Match, a: Actor) => {
  const line = m.actors.filter((o) => o.team === 1).map((o) => o.pos.x).sort((x, y) => y - x)[1];
  return a.pos.x > Math.max(line, m.ball.pos.x, 0) + 0.3;
};
const open = (m: Match, c: Actor, a: Actor) => {
  const d = dist(a.pos, c.pos);
  return !offside(m, a) && d >= 6 && d <= 35 && m.laneClear(c.pos, a.pos, 0) > 2;
};

// ---- solo runs -------------------------------------------------------------
const solo = { set: { n: 0, edge: 0, goals: 0 }, counter: { n: 0, edge: 0, goals: 0 } };
let supSamples = 0, runners = 0, options = 0;
for (const kind of ['set', 'counter'] as const) {
  for (let i = 0; i < N; i++) {
    const seed = 5100 + i * 7919;
    const m = kind === 'set' ? setPiece(seed, p(0, m0z(seed))) : buildMoment(spec('counter', seed)).match;
    const me = m.me;
    let edge = false, shot = false, scored = false, steps = 0;
    m.onEvent = (e) => {
      if (e.type === 'goal' && e.team === 0) scored = true;
    };
    while (!m.over && steps++ < 120 * 15) {
      me.wish = p(0, 0);
      me.targetSpeed = 0;
      if (m.ball.owner === me && !shot) {
        const to = p(goal.x - me.pos.x, goal.z - me.pos.z);
        const d = Math.hypot(to.x, to.z);
        me.wish = dodge(m, p(to.x / d, to.z / d));
        me.targetSpeed = 7.4 * 0.8;
        me.yaw = Math.atan2(-me.wish.x, -me.wish.z);
        if (d < 20) edge = true;
        if (steps % 30 === 0) {
          supSamples++;
          for (const a of m.actors) {
            if (a.team !== 0 || a === me || a.isGK) continue;
            if (a.vel.x > 4 && a.pos.x > me.pos.x - 10) runners++;
            if (open(m, me, a)) options++;
          }
        }
        // Shoot at ~18 m with a man on him; clear of them, carry it on and finish from closer.
        if (d < 12 || (d < 18 && m.nearestOpp(0, me.pos) < 2.5)) {
          const aim = unitTo(me.pos, p(HALF_L, m.rng.sign() * m.rng.range(1.5, 3)));
          m.shoot(me, aim, 2.5, 0.85);
          shot = true;
        }
      } else if (!shot && m.ball.owner && m.ball.owner.team === 1) break;
      m.step(DT);
    }
    solo[kind].n++;
    if (edge) solo[kind].edge++;
    if (scored) solo[kind].goals++;
  }
}
/**
 * Run at goal, but swerve away from a man closing in front, as a player would: the direction he wants,
 * bent away from the nearest opponent ahead within 5 m.
 */
function dodge(m: Match, want: P): P {
  const me = m.me;
  let near: Actor | null = null;
  for (const o of m.actors) {
    if (o.team !== 1 || o.isGK) continue;
    const rx = o.pos.x - me.pos.x, rz = o.pos.z - me.pos.z;
    const ahead = rx * want.x + rz * want.z;
    if (ahead < -0.5 || Math.hypot(rx, rz) > 5) continue;
    if (!near || dist(o.pos, me.pos) < dist(near.pos, me.pos)) near = o;
  }
  if (!near) return want;
  const rx = near.pos.x - me.pos.x, rz = near.pos.z - me.pos.z;
  const side = Math.sign(rx * -want.z + rz * want.x) || 1;
  const k = 1.4 * (1 - dist(near.pos, me.pos) / 6);
  return unitTo(p(0, 0), p(want.x + want.z * side * k, want.z - want.x * side * k));
}

function m0z(seed: number) {
  return ((seed % 17) - 8) * 1.0;
}
function unitTo(a: P, b: P) {
  const d = dist(a, b) || 1;
  return p((b.x - a.x) / d, (b.z - a.z) / d);
}

// ---- shots from range ------------------------------------------------------
const shots = { long: { n: 0, goals: 0 }, close: { n: 0, goals: 0 } };
const corners = { n: 0, goals: 0 };
for (const band of ['long', 'close'] as const) {
  for (let i = 0; i < 180; i++) {
    const seed = 9100 + i * 7919;
    const r = band === 'long' ? 21 + (i % 10) : 8 + (i % 6);
    const ang = (((i * 37) % 21) - 10) * 0.05;
    const at = p(HALF_L - Math.cos(ang) * r, Math.sin(ang) * r);
    const m = setPiece(seed, at);
    const me = m.me;
    // Nobody near him: this is about the keeper, not a block.
    for (const a of m.actors) if (a.team === 1 && !a.isGK && dist(a.pos, at) < 6) a.pos = p(a.pos.x, a.pos.z + (a.pos.z > at.z ? 6 : -6));
    let scored = false;
    m.onEvent = (e) => {
      if (e.type === 'goal' && e.team === 0) scored = true;
    };
    let steps = 0;
    // From range the keeper is set; close in it's a finish taken early, before he can come out.
    for (; steps < 120 * (band === 'long' ? 0.6 : 0.15); steps++) {
      me.wish = p(0, 0);
      me.targetSpeed = 0;
      m.step(DT);
    }
    if (m.ball.owner !== me) continue;
    // A mix of shots a player would hit: anywhere across the goal, placed to leathered, low to rising.
    const z = m.rng.range(-3.4, 3.4);
    const power = m.rng.range(0.55, 1);
    m.shoot(me, unitTo(me.pos, p(HALF_L, z)), m.rng.range(1, 4), power);
    while (!m.over && steps++ < 120 * 5) m.step(DT);
    shots[band].n++;
    if (scored) shots[band].goals++;
    // Struck hard towards a corner: the ones a keeper shouldn't always get to.
    if (band === 'long' && Math.abs(z) > 2.6 && power > 0.85) {
      corners.n++;
      if (scored) corners.goals++;
    }
  }
}

const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
for (const k of ['set', 'counter'] as const) {
  const s = solo[k];
  console.log(`solo run (${k}): reached 20 m untackled ${s.edge}/${s.n} (${pct(s.edge, s.n).toFixed(0)}%), scored ${s.goals}/${s.n} (${pct(s.goals, s.n).toFixed(0)}%)`);
}
console.log(`support while he carries it: ${(runners / supSamples).toFixed(2)} teammates running forward, ${(options / supSamples).toFixed(2)} open options per sample (${supSamples} samples)`);
console.log(`shots: from 21-30 m ${shots.long.goals}/${shots.long.n} scored (${pct(shots.long.goals, shots.long.n).toFixed(0)}%), from 8-13 m ${shots.close.goals}/${shots.close.n} (${pct(shots.close.goals, shots.close.n).toFixed(0)}%); long ones hit hard towards a corner ${corners.goals}/${corners.n}`);
const fails: string[] = [];
// Before the 1v1 defending (defenders fell in behind a dribbler and trailed him) the bot reached 20 m
// untackled 38% of the time through a set side and 80% on a counter; long shots scored ~1-2% then too.
const setGoals = pct(solo.set.goals, solo.set.n);
if (setGoals > 25) fails.push(`a straight solo run through a set side scores ${setGoals.toFixed(0)}% (max 25%)`);
if (pct(solo.set.edge, solo.set.n) > 25) fails.push(`a solo run reaches 20 m untackled through a set side ${pct(solo.set.edge, solo.set.n).toFixed(0)}% of the time (max 25%)`);
if (pct(solo.counter.edge, solo.counter.n) > 60) fails.push(`a solo counter reaches 20 m untackled ${pct(solo.counter.edge, solo.counter.n).toFixed(0)}% of the time (max 60%)`);
if (solo.set.goals + solo.counter.goals === 0) fails.push('a solo run never scores: beating the man should sometimes pay');
if (pct(shots.long.goals, shots.long.n) > 12) fails.push(`shots from 21-30 m score ${pct(shots.long.goals, shots.long.n).toFixed(0)}% (max 12%)`);
if (pct(shots.close.goals, shots.close.n) < 25) fails.push(`shots from 8-13 m score only ${pct(shots.close.goals, shots.close.n).toFixed(0)}% (min 25%)`);
if (fails.length) {
  console.error('FAIL solo\n' + fails.join('\n'));
  process.exit(1);
}
