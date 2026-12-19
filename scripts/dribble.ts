// A player who only runs straight at goal in counters should get robbed, not score.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { Referee } from '../src/engine/referee';
import { p } from '../src/engine/math';
const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
const tally: Record<string, number> = {};
for (let i = 0; i < 60; i++) {
  const spec: MomentSpec = { kind: 'counter', minute: 30, seed: 1000 + i * 7919, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 1 };
  const mo = buildMoment(spec); const m = mo.match; const ref = new Referee(mo, spec);
  m.onEvent = (e) => ref.event(e);
  let steps = 0;
  while (!ref.tick() && steps++ < 120 * 20) {
    const me = m.me; me.wish = p(1, 0); me.targetSpeed = 7.4 * 0.8;
    if (m.ball.owner === me && me.pos.x > 34) m.shoot(me, p(1, -me.pos.z / 30), 2, 0.95);
    m.step(1 / 120);
  }
  const r = ref.result(); const k = r.summary.replace(/ (to|from|by|with) .*/, '');
  tally[k] = (tally[k] ?? 0) + 1;
}
console.log(tally);
