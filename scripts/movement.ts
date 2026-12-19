// Off-ball movement of our side on the ball, over every catalogue moment and several seeds: teammates
// offside when a pass could go, open passing options, jittery targets, and runs in behind that are on.
// The bot holds up to 2 s for a run, then passes to the most open man. Exits non-zero (FAIL) past a limit.
import type { Club, MomentKind, MomentSpec } from '../src/shared/types';
import { CATALOGUE } from '../src/shared/moments';
import { buildMoment, runScript } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { type P, dist, p } from '../src/engine/math';
import { type Actor, HALF_L, HOLD_FOR_SCRIPT, type Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const RUNS = Number(process.argv[2] ?? 6);
const DT = 1 / 120;
const SAMPLE = 12; // steps between on-ball samples: 10 Hz

/** Second-last opponent along +x, the ball, or halfway: whichever is furthest forward. */
const onsideLimit = (m: Match) => {
  const line = m.actors.filter((o) => o.team === 1).map((o) => o.pos.x).sort((x, y) => y - x)[1];
  return Math.max(line, m.ball.pos.x, 0);
};
const offside = (m: Match, a: Actor) => a.pos.x > onsideLimit(m) + 0.3;
/** On a run the moment's data scripted: where he goes isn't the off-ball brain's choice. */
const scripted = (m: Match, a: Actor) => !!a.run && m.t >= a.run.from;

/** Seconds to cover d metres from speed v0, accelerating up to top. */
function timeTo(d: number, v0: number, top: number, accel: number) {
  if (d <= 0) return 0;
  const tUp = Math.max(0, (top - v0) / accel);
  const dUp = v0 * tUp + 0.5 * accel * tUp * tUp;
  if (d <= dUp) return (-v0 + Math.sqrt(v0 * v0 + 2 * accel * d)) / accel;
  return tUp + (d - dUp) / top;
}

/** A forward going in behind whom a through ball can find now: onside at pace near the line, a lane, and he wins the race. */
function runOn(m: Match, from: P): Actor | null {
  const lim = onsideLimit(m);
  if (HALF_L - lim < 10) return null;
  for (const f of m.actors) {
    if (f.team !== 0 || f.isMe || f.isGK || f.home.x <= 8) continue;
    const sp = Math.hypot(f.vel.x, f.vel.z);
    if (f.pos.x > lim + 0.3 || f.pos.x < lim - 4 || sp < 4.5 || f.vel.x < 2.5 || dist(from, f.pos) > 40) continue;
    const at = m.throughSpot(f);
    if (m.laneGap(from, at, 0) < 1.2) continue;
    // Defenders react (0.3 s, as in the sim's interception) and accelerate from where they are.
    const mine = timeTo(dist(f.pos, at), sp, f.sprint, f.accel);
    const beaten = (o: Actor) => 0.3 + timeTo(dist(o.pos, at) - 0.8, Math.max(0, o.vel.x * Math.sign(at.x - o.pos.x)), o.sprint, o.accel) < mine + 0.15;
    if (m.actors.some((o) => o.team === 1 && beaten(o))) continue;
    return f;
  }
  return null;
}

/**
 * Clearance of a pass lane, counting only opponents in front of the passer along it: the man pressing
 * him from goal-side can't block a ball played square or back, though he is close to every lane.
 */
function laneAhead(m: Match, from: P, to: P) {
  const L = dist(from, to) || 1;
  let gap = Infinity;
  for (const o of m.actors) {
    if (o.team === 0) continue;
    const u = ((o.pos.x - from.x) * (to.x - from.x) + (o.pos.z - from.z) * (to.z - from.z)) / (L * L);
    if (u * L < 0.5) continue;
    const k = Math.min(1, u);
    gap = Math.min(gap, Math.hypot(from.x + (to.x - from.x) * k - o.pos.x, from.z + (to.z - from.z) * k - o.pos.z));
  }
  return gap;
}

const openOptions = (m: Match, c: Actor) =>
  m.actors.filter((a) => {
    if (a.team !== c.team || a === c || a.isGK || offside(m, a)) return false;
    const d = dist(a.pos, c.pos);
    return d >= 6 && d <= 35 && laneAhead(m, c.pos, a.pos) > 2;
  }).length;

const ids: { kind: MomentKind; id?: string }[] = [
  ...(['buildup', 'switch', 'counter', 'edge'] as const).map((kind) => ({ kind })),
  ...CATALOGUE.filter((d) => !d.legacy).map((d) => ({ kind: d.kind, id: d.id })),
];

let samples = 0, offSamples = 0, offScripted = 0, optSum = 0;
// The player's own possessions only: what he sees when he looks up.
let meSamples = 0, meOff = 0, meOffScripted = 0, meFew = 0;
let jitWin = 0, jitBad = 0;
let poss = 0, possRun = 0;
const thr = { own: 0, ownDone: 0, script: 0, scriptDone: 0, offside: 0 };
const countOffside = (m: Match, c: Actor) => {
  const off = m.actors.filter((a) => a.team === 0 && a !== c && offside(m, a));
  if (off.some((a) => !scripted(m, a))) offSamples++;
  else if (off.length) offScripted++;
};

for (const { kind, id } of ids) {
  for (let i = 0; i < RUNS; i++) {
    const spec: MomentSpec = { kind, momentId: id, minute: 30, seed: 4100 + i * 7919, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 };
    const mo = buildMoment(spec);
    const m = mo.match;
    const ref = new Referee(mo, spec);
    let through: Actor | null = null;
    let own = false;
    m.onEvent = (e) => {
      ref.event(e);
      if (!through) return;
      if (e.type === 'control') {
        if (e.by === through && e.wasIntended) thr[own ? 'ownDone' : 'scriptDone']++;
        through = null;
      } else if (e.type === 'offside') {
        thr.offside++;
        through = null;
      } else if (e.type === 'tackle' || e.type === 'out') through = null;
    };
    // Per support player over the current second: his target relative to his anchor at each think.
    const track = new Map<Actor, { first: P | null; last: P | null; path: number; at: number; tgt: P }>();
    let gotAt = -1, sawRun = false, steps = 0;
    while (!ref.tick() && steps++ < 120 * 40) {
      const me = m.me;
      me.wish = p(0, 0);
      me.targetSpeed = 5;
      const c = m.ball.owner;
      const sample = steps % SAMPLE === 0;
      if (c === me) {
        if (gotAt < 0) {
          gotAt = m.t;
          sawRun = false;
          poss++;
        }
        const held = m.t - gotAt;
        const runner = runOn(m, me.pos);
        if (runner && !sawRun) {
          sawRun = true;
          possRun++;
        }
        if (sample && held >= 0.4) {
          samples++;
          countOffside(m, me);
          const open = openOptions(m, me);
          optSum += open;
          meSamples++;
          if (open < 2) meFew++;
          const off = m.actors.filter((a) => a.team === 0 && a !== me && offside(m, a));
          if (off.some((a) => !scripted(m, a))) meOff++;
          else if (off.length) meOffScripted++;
        }
        if (runner && held > 0.3) {
          own = !scripted(m, runner);
          thr[own ? 'own' : 'script']++;
          m.throughBall(me, runner, false);
          through = runner;
          gotAt = -1;
        } else if (held > 2) {
          gotAt = -1;
          if (me.pos.x > 30 && Math.abs(me.pos.z) < 15) m.shoot(me, p(1, -me.pos.z / 30), 2, 0.9);
          else {
            const mates = m.actors.filter((a) => a.team === 0 && !a.isMe && !a.isGK && !offside(m, a));
            const score = (a: Actor) => Math.min(5, m.laneGap(me.pos, a.pos, 0)) + a.pos.x * 0.04 - (dist(a.pos, me.pos) > 35 ? 5 : 0);
            const best = mates.sort((a, b) => score(b) - score(a))[0];
            if (best) m.pass(me, best.pos, dist(me.pos, best.pos) > 30, best);
          }
        }
      } else {
        gotAt = -1;
        // AI carriers on our side who are free to pass.
        if (sample && c && c.team === 0 && c.holdUntil < HOLD_FOR_SCRIPT && !c.scripted) {
          samples++;
          countOffside(m, c);
          optSum += openOptions(m, c);
        }
      }
      // Targets are read when a think resets them: between thinks the anchor slides with the ball while
      // the target waits, which isn't the player changing his mind.
      const ours = m.possession() === 0 && m.t > 0.5;
      for (const a of m.actors) {
        if (a.team !== 0 || a.isMe || a.isGK) continue;
        let tr = track.get(a);
        if (!tr) track.set(a, (tr = { first: null, last: null, path: 0, at: m.t, tgt: p(a.target.x, a.target.z) }));
        if (!ours || c === a || m.ball.intended === a || scripted(m, a)) {
          tr.first = tr.last = null;
          tr.path = 0;
          tr.at = m.t;
          continue;
        }
        if (a.target.x !== tr.tgt.x || a.target.z !== tr.tgt.z) {
          tr.tgt = p(a.target.x, a.target.z);
          const anc = m.anchor(a, true);
          const rel = p(a.target.x - anc.x, a.target.z - anc.z);
          if (tr.last) tr.path += dist(rel, tr.last);
          else tr.first = rel;
          tr.last = rel;
        }
        if (m.t - tr.at >= 1) {
          // Back-and-forth, not distance: a run or a drift along the line goes one way and is fine.
          jitWin++;
          if (tr.first && tr.last && tr.path - dist(tr.last, tr.first) > 3) jitBad++;
          tr.path = 0;
          tr.first = tr.last;
          tr.at = m.t;
        }
      }
      m.step(DT);
      runScript(mo);
      ref.look(mo.lookYaw);
      ref.track(DT);
    }
  }
}

const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
const tried = thr.own + thr.script;
const done = thr.ownDone + thr.scriptDone;
const r = {
  offside: pct(offSamples, samples),
  options: samples ? optSum / samples : 0,
  few: pct(meFew, meSamples),
  jitter: pct(jitBad, jitWin),
  runs: pct(possRun, poss),
  through: pct(done, tried),
};
console.log(
  `movement (${ids.length} moments x ${RUNS})\n` +
    `  offside   ${r.offside.toFixed(1)}% of ${samples} on-ball samples have a teammate offside (another ${pct(offScripted, samples).toFixed(1)}% only on scripted runs)\n` +
    `  options   ${r.options.toFixed(2)} open passes per sample (onside, 6-35 m, lane clear by 2 m)\n` +
    `  player    on the ball (${meSamples} samples): fewer than 2 open options ${r.few.toFixed(1)}%, a teammate offside ${pct(meOff, meSamples).toFixed(1)}% (another ${pct(meOffScripted, meSamples).toFixed(1)}% only on scripted runs)\n` +
    `  jitter    ${r.jitter.toFixed(1)}% of ${jitWin} support-player seconds wander > 3 m back and forth\n` +
    `  runs      a run in behind was on in ${r.runs.toFixed(1)}% of ${poss} possessions by the player\n` +
    `  through   ${done}/${tried} completed (${r.through.toFixed(0)}%), ${thr.offside} offside; own runs ${thr.ownDone}/${thr.own}, scripted runs ${thr.scriptDone}/${thr.script}`,
);
// The random brain this replaced, measured after mirrored moments were fixed to place everyone on
// the right flank: offside ~32%, jitter ~23%, runs ~29%. Before offside-safe runs (scripted runs bend at
// the line, early data runs delayed): with the player on the ball a teammate was offside ~20% of the
// time (~12% on scripted runs), and he had fewer than 2 open options ~11%. Options, runs and through
// balls are collapse guards, not improvement targets.
const fails: string[] = [];
if (r.offside > 10) fails.push(`teammates offside in ${r.offside.toFixed(1)}% of on-ball samples (max 10%)`);
const meOffAll = pct(meOff + meOffScripted, meSamples);
if (meOffAll > 9) fails.push(`with the player on the ball a teammate is offside ${meOffAll.toFixed(1)}% of the time, scripted runs included (max 9%)`);
if (r.few > 13) fails.push(`the player has fewer than 2 open options ${r.few.toFixed(1)}% of the time (max 13%)`);
if (r.options < 2.0) fails.push(`only ${r.options.toFixed(2)} open options per sample (min 2.0)`);
if (r.jitter > 10) fails.push(`support targets jitter in ${r.jitter.toFixed(1)}% of player-seconds (max 10%)`);
if (r.runs < 20) fails.push(`a run in behind was on in only ${r.runs.toFixed(1)}% of possessions (min 20%)`);
if (tried < 30 || r.through < 25) fails.push(`through balls into runs completed ${done}/${tried} (min 30 tried, 25%)`);
if (thr.offside > tried * 0.1) fails.push(`${thr.offside}/${tried} through balls offside (max 10%)`);
if (fails.length) {
  console.error('FAIL movement\n' + fails.join('\n'));
  process.exit(1);
}
