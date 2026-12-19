// Offside, letting a pass run (dummy) and shielding: each rule both fires and stays quiet when it should.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { p } from '../src/engine/math';
import type { Match } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const spec = (kind: MomentSpec['kind'], seed: number): MomentSpec => ({ kind, minute: 30, seed, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 10 });
const fails: string[] = [];
const expect = (ok: boolean, what: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) fails.push(what); };
const run = (m: Match, secs: number) => { for (let i = 0; i < secs * 120 && !m.over; i++) m.step(1 / 120); };
const lastLine = (m: Match) => m.actors.filter((a) => a.team === 1).map((a) => a.pos.x).sort((a, b) => b - a)[1];

// Offside: a pass to a man 4 m beyond the second-last defender is whistled; one 3 m onside is not.
for (const [label, offset, want] of [['offside', 4, true], ['onside', -3, false]] as const) {
  const m = buildMoment(spec('counter', 4242)).match;
  const st = m.actors.find((a) => a.team === 0 && a.num === 9)!;
  // Only their keeper and one defender, wide of the pass, set the line: nobody can cut the ball out.
  const keeper = m.actors.find((a) => a.team === 1 && a.isGK)!;
  const lastMan = m.actors.find((a) => a.team === 1 && a.num === 4)!;
  m.actors = [m.me, st, keeper, lastMan];
  lastMan.pos = p(m.me.pos.x + 20, m.me.pos.z + 25);
  lastMan.pressFrom = 999;
  st.run = null;
  st.pos = p(lastLine(m) + offset, m.me.pos.z + 3);
  m.give(m.me);
  let whistled = false;
  m.onEvent = (e) => { if (e.type === 'offside') whistled = true; };
  m.pass(m.me, st.pos, false, st);
  run(m, 3);
  expect(whistled === want, `${label}: pass to a man ${offset > 0 ? offset + ' m beyond' : -offset + ' m behind'} the line ${want ? 'is' : 'is not'} whistled`);
}

// Let it run: the incoming service carries on to the man behind and counts as the player's pass.
{
  const mo = buildMoment(spec('buildup', 77));
  const m = mo.match;
  const ref = new Referee(mo, spec('buildup', 77));
  m.onEvent = (e) => ref.event(e);
  const behind = m.actors.find((a) => a.team === 0 && a.num === 10)!;
  behind.run = null;
  // Their outfield players are taken off so nobody can cut the ball out: whether a defender happens
  // to stand in its path depends on every random draw before it, which isn't the rule under test.
  m.actors = m.actors.filter((a) => a.team === 0 || a.isGK);
  let let_ = false, got: string | null = null;
  for (let i = 0; i < 120 * 6 && !m.over; i++) {
    for (const s of mo.script) if (!s.done && m.t >= s.at) s.done = s.fn(m) !== false;
    // Stand the 10 in the ball's path, 8 m behind the player, once the service is on its way.
    if (!let_ && m.ball.intended === m.me && !m.ball.owner) {
      const d = Math.hypot(m.ball.vel.x, m.ball.vel.z);
      behind.pos = p(m.me.pos.x + (m.ball.vel.x / d) * 8, m.me.pos.z + (m.ball.vel.z / d) * 8);
      behind.vel = p(0, 0);
      if (Math.hypot(m.ball.pos.x - m.me.pos.x, m.ball.pos.z - m.me.pos.z) < 6) let_ = !!m.letRun(m.me);
    }
    if (m.ball.owner && got === null && let_) got = m.ball.owner.label;
    m.step(1 / 120);
  }
  expect(let_, 'let it run: a teammate in the ball\'s path is found');
  expect(got === 'the 10', `let it run: the ball reaches the man behind (reached ${got})`);
  expect(ref.result().stats.passes === 1, 'let it run: it counts as the player\'s pass');
}

// Shielding: a defender pinned behind the player can't reach the ball through him (he has to come
// round); one in front still takes it.
const tackleTime = (behind: boolean) => {
  const m = buildMoment(spec('counter', 99)).match;
  const def = m.actors.find((a) => a.team === 1 && a.num === 6)!;
  m.actors = [m.me, def];
  m.give(m.me);
  m.me.yaw = -Math.PI / 2; // facing +x
  m.me.wish = p(0, 0);
  m.me.targetSpeed = 0;
  let at = -1;
  m.onEvent = (e) => { if (e.type === 'tackle' && at < 0) at = m.t; };
  for (let i = 0; i < 120 * 5 && at < 0; i++) {
    def.pos = p(m.me.pos.x + (behind ? -0.9 : 0.9), m.me.pos.z);
    def.vel = p(0, 0);
    def.pressFrom = 999;
    m.step(1 / 120);
  }
  return at;
};
const front = tackleTime(false), back = tackleTime(true);
expect(front > 0, `shielding: a defender in front takes the ball (${front.toFixed(2)}s)`);
expect(back < 0, `shielding: a defender pinned behind never takes it (${back < 0 ? 'never' : back.toFixed(2) + 's'})`);

if (fails.length) process.exit(1);
