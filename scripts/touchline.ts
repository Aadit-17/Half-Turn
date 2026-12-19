// Passes toward the touchline that nobody controls should stop in play, not roll out.
import type { Club, MomentSpec } from '../src/shared/types';
import { buildMoment } from '../src/engine/scenarios';
import { p } from '../src/engine/math';
import { HALF_W } from '../src/engine/sim';

const club: Club = { id: 'a', name: 'A', short: 'AAA', color: '#0f5b3a', trim: '#fff', strength: 0.72 };
let out = 0;
let total = 0;
for (let i = 0; i < 40; i++) {
  for (const side of [1, -1]) {
    const spec: MomentSpec = { kind: 'counter', minute: 30, seed: 500 + i * 131, club, opponent: club, home: true, scoreFor: 0, scoreAgainst: 0, difficulty: 0.5, matchday: 1 };
    const m = buildMoment(spec).match;
    // Empty pitch: only the passer, so nobody can collect it.
    m.actors = [m.me];
    m.give(m.me);
    const target = p(m.me.pos.x + 10 + i * 0.3, side * (HALF_W - 1 - (i % 5)));
    m.pass(m.me, target, i % 3 === 0, null);
    for (let s = 0; s < 120 * 8 && !m.over; s++) m.step(1 / 120);
    total++;
    if (m.over || Math.abs(m.ball.pos.z) > HALF_W) out++;
  }
}
console.log(`${out}/${total} unclaimed passes toward the touchline went out`);
process.exit(out ? 1 : 0);
