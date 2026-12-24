// A pass that comes off a defender is only lost if they then control it: deflected back to the player,
// on to a teammate or out off the defender keeps it alive; a pass he simply controls is still "Pass cut
// out". Exits non-zero on FAIL.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { p } from '../src/engine/math';
import type { Actor, Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const DT = 1 / 120;
const N = Number(process.argv[2] ?? 60);

type Case = 'back' | 'mate' | 'out' | 'intercept';
function setup(seed: number) {
  const spec: MomentSpec = { kind: 'buildup', minute: 30, seed, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 };
  const mo = buildMoment(spec);
  const m = mo.match;
  mo.script = [];
  mo.limit = 30;
  const me = m.me;
  const mate = m.actors.find((a) => a.team === 0 && a.num === 10)!;
  const def = m.actors.find((a) => a.team === 1 && a.num === 7)!;
  // Just the three of them: nobody else can touch the ball.
  m.actors = [me, mate, def];
  for (const a of m.actors) {
    a.run = null;
    a.pressFrom = null;
    a.scripted = false;
    a.holdUntil = 0;
    a.vel = p(0, 0);
  }
  // In our own half, so nobody can be offside.
  me.pos = p(-30, 0);
  mate.pos = p(-10, m.rng.range(-1, 1));
  def.pos = p(-30 + m.rng.range(5, 7), m.rng.range(-0.25, 0.25));
  def.target = { ...def.pos };
  m.give(me);
  me.holdUntil = 0;
  const ref = new Referee(mo, spec);
  m.onEvent = (e) => ref.event(e);
  return { mo, m, ref, me, mate, def };
}

const steps = (m: Match, ref: Referee, secs: number, me: Actor, chase = false, until = () => false) => {
  for (let i = 0; i < secs * 120 && !m.over && !until(); i++) {
    me.wish = p(0, 0);
    me.targetSpeed = 0;
    if (chase && !m.ball.owner) {
      const dx = m.ball.pos.x - me.pos.x, dz = m.ball.pos.z - me.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      me.wish = p(dx / d, dz / d);
      me.targetSpeed = 6;
    }
    m.step(DT);
    ref.track(DT);
    if (ref.tick()) return true;
  }
  return false;
};

const tally: Record<Case, { n: number; ok: number; bad: string[] }> = {
  back: { n: 0, ok: 0, bad: [] },
  mate: { n: 0, ok: 0, bad: [] },
  out: { n: 0, ok: 0, bad: [] },
  intercept: { n: 0, ok: 0, bad: [] },
};
const note = (c: Case, ok: boolean, what: string) => {
  tally[c].n++;
  if (ok) tally[c].ok++;
  else if (tally[c].bad.length < 3) tally[c].bad.push(what);
};

for (const c of ['back', 'mate', 'out', 'intercept'] as const) {
  for (let i = 0; i < N; i++) {
    const { m, ref, me, mate, def } = setup(88000 + i * 7919 + c.length * 131);
    let firstControl: Actor | null = null;
    let deflected = false;
    let prevSp = 0;
    m.onEvent = (e) => {
      ref.event(e);
      if (e.type === 'control' && !firstControl) firstControl = e.by;
    };
    m.step(DT);
    m.pass(me, mate.pos, false, mate);
    // A firm ball deflects often; a soft one (under 9 m/s) is simply taken.
    if (c === 'intercept') {
      const s = Math.hypot(m.ball.vel.x, m.ball.vel.z);
      m.ball.vel.x *= 7 / s;
      m.ball.vel.z *= 7 / s;
    }
    prevSp = Math.hypot(m.ball.vel.x, m.ball.vel.z);
    for (let k = 0; k < 120 * 2 && !firstControl && !deflected && !m.over; k++) {
      m.step(DT);
      ref.track(DT);
      ref.tick();
      const sp = Math.hypot(m.ball.vel.x, m.ball.vel.z);
      if (!m.ball.owner && !firstControl && sp < prevSp * 0.75 && prevSp > 9) deflected = true;
      prevSp = sp;
    }
    if (c === 'intercept') {
      if (deflected || firstControl !== def) continue;
      steps(m, ref, 2, me);
      const r = ref.result();
      note(c, r.summary.startsWith('Pass cut out') && r.stats.turnovers === 1, `${r.summary} (turnovers ${r.stats.turnovers})`);
      continue;
    }
    if (!deflected) continue;
    const b = m.ball;
    if (c === 'back') {
      // It comes off him straight back towards the player.
      const dx = me.pos.x - b.pos.x, dz = me.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      b.vel = { x: (dx / d) * 6, y: 0.5, z: (dz / d) * 6 };
      firstControl = null;
      steps(m, ref, 3, me, true, () => firstControl !== null);
      if (firstControl !== me) continue;
      const alive = ref.endAt === null;
      // He plays on; if their man then nicks it off him, that's being robbed, not a pass cut out.
      let robbed = 0;
      const prev = m.onEvent;
      m.onEvent = (e) => {
        prev(e);
        if (e.type === 'tackle' && e.victim === me) robbed++;
      };
      steps(m, ref, 3, me);
      const r = ref.result();
      const want = robbed ? r.summary.startsWith('Robbed') && r.stats.turnovers === robbed : !r.summary.startsWith('Pass cut out') && r.stats.turnovers === 0;
      note(c, alive && want, `alive=${alive} robbed=${robbed} ${r.summary} (turnovers ${r.stats.turnovers})`);
    } else if (c === 'mate') {
      const dx = mate.pos.x - b.pos.x, dz = mate.pos.z - b.pos.z, d = Math.hypot(dx, dz);
      b.vel = { x: (dx / d) * 7, y: 0.3, z: (dz / d) * 7 };
      firstControl = null;
      steps(m, ref, 3, me);
      if (firstControl !== mate) continue;
      steps(m, ref, 0.5, me);
      const r = ref.result();
      note(c, !r.summary.startsWith('Pass cut out') && r.stats.turnovers === 0, `${r.summary} (turnovers ${r.stats.turnovers})`);
    } else {
      // Off the defender and out over the touchline: our throw, not a ball the player gave away.
      b.vel = { x: 2, y: 0.5, z: 30 };
      steps(m, ref, 3, me);
      const r = ref.result();
      note(c, !r.summary.startsWith('Gave it away') && !r.summary.startsWith('Pass cut out') && r.stats.turnovers === 0, `${r.summary} (turnovers ${r.stats.turnovers})`);
    }
  }
}

const fails: string[] = [];
const label: Record<Case, string> = {
  back: 'deflected back to the player: play goes on, a later tackle is "Robbed"',
  mate: 'deflected on to a teammate: play goes on, no turnover',
  out: 'deflected out off the defender: not given away',
  intercept: 'defender controls it: "Pass cut out", one turnover',
};
for (const c of ['back', 'mate', 'out', 'intercept'] as const) {
  const t = tally[c];
  const ok = t.n >= 10 && t.ok === t.n;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label[c]}: ${t.ok}/${t.n}${t.bad.length ? '  e.g. ' + t.bad.join(' | ') : ''}`);
  if (!ok) fails.push(label[c]);
}
if (fails.length) {
  console.error('FAIL deflect\n' + fails.join('\n'));
  process.exit(1);
}
