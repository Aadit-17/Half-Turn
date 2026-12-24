// Can our teammates finish? Over many seeds: a through ball to a runner in behind, a cut-back to a man
// arriving in the box, a 1v1 against the keeper and a long shot from 20-25 m, each finished by the AI
// (carrierBrain) against their keeper (keeperBrain). Prints rates with PASS/FAIL; exits non-zero on FAIL.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { type P, clamp, dist, p } from '../src/engine/math';
import { type Actor, HALF_L, type Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const DT = 1 / 120;
const N = Number(process.argv[2] ?? 200);

/** Both sides in shape around the ball at `at`, the player on it, nothing scripted. */
function scene(seed: number, at: P): Match {
  const spec: MomentSpec = { kind: 'buildup', minute: 30, seed, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 };
  const m = buildMoment(spec).match;
  m.ball.pos = { x: at.x, y: 0.11, z: at.z };
  for (const a of m.actors) {
    a.run = null;
    a.pressFrom = null;
    a.scripted = false;
    a.holdUntil = 0;
    a.vel = p(0, 0);
    const anc = m.anchor(a, a.team === 0);
    a.pos = p(anc.x + m.rng.range(-1.5, 1.5), anc.z + m.rng.range(-1.5, 1.5));
    a.target = { ...a.pos };
    if (a.isGK) a.pos = p(a.team === 0 ? -HALF_L + 1.2 : HALF_L - 1.2, at.z * 0.1);
  }
  m.feedMe = false;
  return m;
}
const ours = (m: Match, n: number) => m.actors.find((a) => a.team === 0 && a.num === n)!;
const theirs = (m: Match, n: number) => m.actors.find((a) => a.team === 1 && a.num === n)!;
const outfield = (m: Match, team: 0 | 1) => m.actors.filter((a) => a.team === team && !a.isGK);
/** Our men not in the move go back out of it (no easy pass to dodge the finish). */
function parkOurs(m: Match, keep: Actor[]) {
  for (const a of outfield(m, 0)) if (!keep.includes(a)) a.pos = p(clamp(a.pos.x, -40, 5), a.pos.z);
}
/** Theirs not in the move drop well clear of it, as if beaten by the ball. */
function clearTheirs(m: Match, around: P, r: number, keep: Actor[]) {
  for (const a of outfield(m, 1)) {
    if (keep.includes(a) || dist(a.pos, around) > r) continue;
    a.pos = p(around.x - r - m.rng.range(0, 6), a.pos.z);
  }
}
const inBox = (q: P) => q.x > HALF_L - 16.5 && Math.abs(q.z) < 20.16;

interface Tally {
  n: number;
  clean: number;
  shots: number;
  goals: number;
  saved: number;
  blocked: number;
  wide: number;
  /** Clean, but no shot: he passed it, lost it, or was still on it when time ran out. */
  passed: number;
  lost: number;
}
const blank = (): Tally => ({ n: 0, clean: 0, shots: 0, goals: 0, saved: 0, blocked: 0, wide: 0, passed: 0, lost: 0 });

/** Play on until the move ends. A clean ball is one the finisher controlled in the box (or already had). */
function play(m: Match, t: Tally, finisher: Actor, needControl: boolean, secs = 7) {
  let clean = !needControl;
  let shot = false;
  let outcome: 'goal' | 'saved' | 'blocked' | 'wide' | null = null;
  let other: 'passed' | 'lost' | null = null;
  m.onEvent = (e) => {
    if (clean && !shot && !other && e.type === 'kick' && e.by === finisher && e.kind !== 'shot') other = 'passed';
    if (clean && !shot && !other && e.type === 'control' && e.by.team === 1) other = 'lost';
    if (e.type === 'control' && e.by === finisher && !clean && !shot && inBox(e.by.pos)) clean = true;
    if (e.type === 'kick' && e.by === finisher && e.kind === 'shot' && clean && !shot) shot = true;
    if (!shot || outcome) return;
    if (e.type === 'goal' && e.team === 0) outcome = 'goal';
    else if (e.type === 'save') outcome = 'saved';
    else if (e.type === 'control' && e.by.team === 1) outcome = 'blocked';
    else if (e.type === 'out') outcome = 'wide';
  };
  for (let s = 0; s < 120 * secs && !m.over && !outcome && !other; s++) {
    m.me.wish = p(0, 0);
    m.me.targetSpeed = 0;
    m.step(DT);
    // Before he has it clean, losing the ball ends the try.
    if (!clean && m.ball.owner && m.ball.owner.team === 1) break;
  }
  t.n++;
  if (!clean) return;
  t.clean++;
  if (shot) t.shots++;
  if (outcome === 'goal') t.goals++;
  else if (outcome === 'saved') t.saved++;
  else if (outcome === 'blocked') t.blocked++;
  else if (outcome === 'wide') t.wide++;
  else if (!shot && other) t[other]++;
}

// ---- through ball to a runner in behind ---------------------------------------
const through = blank();
for (let i = 0; i < N; i++) {
  const m = scene(41000 + i * 7919, p(20, 0));
  const me = m.me;
  const side = i % 2 ? 1 : -1;
  me.pos = p(20 + m.rng.range(-3, 3), side * m.rng.range(0, 10));
  m.give(me);
  const nine = ours(m, 9);
  // He is level with the line and already moving, as a runner is when the pass is released.
  const lineX = HALF_L - m.rng.range(18, 22);
  nine.pos = p(lineX - 0.5, side * m.rng.range(-4, 8));
  nine.vel = p(6, -Math.sign(nine.pos.z) * 0.8);
  nine.run = { from: 0, speed: nine.sprint, points: [p(HALF_L - 8, nine.pos.z * 0.4)] };
  const cbs = [theirs(m, 4), theirs(m, 5)];
  // He has gone between the centre-backs, who are caught flat and have to turn.
  cbs[0].pos = p(lineX + m.rng.range(0, 1), nine.pos.z + m.rng.range(4, 7));
  cbs[1].pos = p(lineX + m.rng.range(0, 1), nine.pos.z - m.rng.range(4, 7));
  for (const a of outfield(m, 1)) if (!cbs.includes(a) && a.pos.x > lineX - 4) a.pos = p(lineX - m.rng.range(4, 10), a.pos.z);
  // Nobody in the passing lane: this is about the finish, not the pass.
  for (const a of outfield(m, 1)) if (!cbs.includes(a) && dist(a.pos, me.pos) < 8) a.pos = p(a.pos.x, a.pos.z + (a.pos.z > me.pos.z ? 8 : -8));
  parkOurs(m, [me, nine]);
  m.step(DT);
  m.throughBall(me, nine, false);
  play(m, through, nine, true);
}

// ---- cut-back from the byline ---------------------------------------------------
const cutback = blank();
for (let i = 0; i < N; i++) {
  const side = i % 2 ? 1 : -1;
  const m = scene(52000 + i * 7919, p(HALF_L - 4, side * 12));
  const me = m.me;
  me.pos = p(HALF_L - m.rng.range(2.5, 5), side * m.rng.range(9, 14));
  m.give(me);
  const ten = ours(m, 10);
  ten.pos = p(HALF_L - m.rng.range(10, 14), side * m.rng.range(-3, 4));
  ten.vel = p(2.5, 0);
  ten.target = p(ten.pos.x + 2, ten.pos.z);
  // Their back line has dropped onto the six-yard box and the near post; a midfielder trails the runner.
  const deep = [theirs(m, 4), theirs(m, 5), theirs(m, 2), theirs(m, 3)];
  deep[0].pos = p(HALF_L - m.rng.range(2, 4), side * m.rng.range(2, 4));
  deep[1].pos = p(HALF_L - m.rng.range(3, 6), -side * m.rng.range(0, 3));
  deep[2].pos = p(me.pos.x - m.rng.range(0.5, 2), me.pos.z + side * m.rng.range(1.2, 2));
  deep[3].pos = p(HALF_L - m.rng.range(6, 9), -side * m.rng.range(5, 9));
  const trail = theirs(m, 6);
  trail.pos = p(ten.pos.x - m.rng.range(3, 6), ten.pos.z + side * m.rng.range(1, 3));
  for (const a of outfield(m, 1)) if (![...deep, trail].includes(a) && a.pos.x > HALF_L - 22) a.pos = p(HALF_L - m.rng.range(22, 28), a.pos.z);
  parkOurs(m, [me, ten]);
  for (const a of m.actors) a.target = { ...a.pos };
  m.step(DT);
  m.pass(me, ten.pos, false, ten);
  play(m, cutback, ten, true);
}

// ---- 1v1: through on the keeper, defenders beaten -----------------------------
const oneVone = blank();
for (let i = 0; i < N; i++) {
  const r = 16 + (i % 7);
  const z = ((i * 37) % 13) - 6;
  const at = p(HALF_L - r, z);
  const m = scene(63000 + i * 7919, at);
  const nine = ours(m, 9);
  nine.pos = p(at.x - 0.6, at.z);
  nine.vel = p(6.5, 0);
  m.give(nine);
  nine.holdUntil = 0;
  clearTheirs(m, at, 30, []);
  // The beaten defenders chase from 6-10 m behind.
  for (const a of outfield(m, 1)) if (Math.abs(a.pos.z - at.z) < 15 && a.pos.x > at.x - 6) a.pos = p(at.x - m.rng.range(6, 10), a.pos.z);
  parkOurs(m, [nine]);
  m.me.pos = p(-10, 20);
  play(m, oneVone, nine, false, 8);
}

// ---- long shot: 20-25 m, a man closing him down ---------------------------------
const long = blank();
for (let i = 0; i < N; i++) {
  const r = 20 + (i % 6);
  const ang = (((i * 37) % 17) - 8) * 0.05;
  const at = p(HALF_L - Math.cos(ang) * r, Math.sin(ang) * r);
  const m = scene(74000 + i * 7919, at);
  const ten = ours(m, 10);
  ten.pos = p(at.x - 0.6, at.z);
  m.give(ten);
  ten.holdUntil = 0;
  // Space to shoot (nobody in front), but a man closing from the side: he has to hit it now.
  for (const a of outfield(m, 1)) {
    const ahead = a.pos.x > at.x - 2 && Math.abs(a.pos.z - at.z) < Math.max(4, (a.pos.x - at.x) * 0.5);
    if (ahead || dist(a.pos, at) < 6) a.pos = p(a.pos.x, a.pos.z + (a.pos.z > at.z ? 1 : -1) * 9);
  }
  const closer = theirs(m, 6);
  closer.pos = p(at.x + 0.5, at.z + (at.z > 0 ? -1 : 1) * 2.4);
  closer.target = { ...ten.pos };
  parkOurs(m, [ten]);
  m.me.pos = p(-10, 20);
  play(m, long, ten, false, 6);
}

// ---- report -------------------------------------------------------------------
const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
const fails: string[] = [];
/** perShot: rate over shots taken (a long shot he chose not to take isn't a miss). */
function report(name: string, t: Tally, lo: number, hi: number, minClean: number, perShot = false) {
  const rate = pct(t.goals, perShot ? t.shots : t.clean);
  const ok = rate >= lo && rate <= hi && pct(t.clean, t.n) >= minClean;
  const line =
    `${ok ? 'PASS' : 'FAIL'} ${name.padEnd(28)} scored ${t.goals}/${perShot ? t.shots : t.clean} (${rate.toFixed(0)}%, want ${lo}-${hi}%)` +
    `  clean ${t.clean}/${t.n}  shots ${t.shots}  saved ${t.saved}  blocked ${t.blocked}  wide ${t.wide}  passed ${t.passed}  lost ${t.lost}`;
  console.log(line);
  if (!ok) fails.push(line);
}
report('through ball, runner in box', through, 55, 75, 50);
report('cut-back to a man arriving', cutback, 55, 75, 50);
report('1v1 vs the keeper', oneVone, 45, 65, 90);
report('long shot 20-25 m', long, 5, 12, 90, true);
if (fails.length) {
  console.error('FAIL finish\n' + fails.join('\n'));
  process.exit(1);
}
