// Through balls in counters: carry it, release into an open lane; most should reach the runner.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { p } from '../src/engine/math';
const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const tally: Record<string, number> = {};
let thr = 0, done = 0, goals = 0;
for (let i = 0; i < 60; i++) {
  const spec: MomentSpec = { kind: 'counter', minute: 30, seed: 1000 + i * 7919, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 1 };
  const mo = buildMoment(spec); const m = mo.match; const ref = new Referee(mo, spec);
  m.onEvent = (e) => ref.event(e);
  let steps = 0, played = false;
  while (!ref.tick() && steps++ < 120 * 20) {
    const me = m.me; me.wish = p(1, 0); me.targetSpeed = 5.9;
    if (m.ball.owner === me && !played) {
      // Release only into a runner whose lane is open, as a player who looked would.
      const runner = m.actors
        .filter((a) => a.team === 0 && a.home.x > 8)
        .map((a) => ({ a, gap: m.laneGap(me.pos, m.throughSpot(a), 0) }))
        .sort((x, y) => y.gap - x.gap)[0];
      if ((runner.gap > 2.5 && me.pos.x > 15) || m.nearestOpp(0, me.pos) < 1.8) {
        m.throughBall(me, runner.a, false);
        played = true;
      }
    }
    m.step(1 / 120); ref.track(1 / 120);
  }
  const r = ref.result();
  thr += r.stats.throughBalls; done += r.stats.throughBallsCompleted; goals += r.teamGoal ? 1 : 0;
  const k = r.summary.replace(/ (to|from|by|with) .*/, '');
  tally[k] = (tally[k] ?? 0) + 1;
}
console.log(`through balls ${done}/${thr} completed, ${goals} goals`, tally);
